import os
import tempfile
import unittest
from unittest.mock import patch
import io
import zipfile

from fastapi.testclient import TestClient
import app
from engine import dashboard, seed


class DemoTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        original = app.DB
        self.addCleanup(setattr, app, "DB", original)
        app.DB = os.path.join(self.temp.name,"demo.db")
        self.client = TestClient(app.app)

    def plan(self, memory=True):
        return self.client.get("/api/plan",params={"memory":memory}).json()

    def change(self, action, expected=200, **data):
        data.setdefault("revision",self.plan()["revision"])
        result=self.client.post("/api/change/"+action,json=data)
        self.assertEqual(result.status_code,expected,result.text)

    def test_demo(self):
        on, off = self.plan(), self.plan(False)
        self.assertEqual(len(on["history"]),40)
        self.assertEqual([on["raw"],on["load"],on["capacity"]],[24,34.5,25])
        self.assertEqual([off["load"],off["moves"]],[24,[]])
        self.assertEqual(on["moves"],[41,49])
        self.change("move")
        self.assertEqual(self.plan()["load"],24)
        self.change("restore",id=41)
        self.assertEqual(self.plan()["load"],32)
        self.change("reset")
        self.assertEqual(self.plan()["load"],34.5)

    def test_learning(self):
        self.change("close",400,id=41,days=12)
        self.change("close",id=41,days=12,reason="Design changes")
        self.change("finish",400)
        for t in self.plan()["tasks"][1:]:
            self.change("defer",id=t["id"])
        self.change("finish")
        for kind,expected in [("Frontend",4.4),("Backend",2),("DevOps",2)]:
            self.change("add",title="New task",days=2,owner="Ravi Kumar",kind=kind)
            self.assertEqual(self.plan()["tasks"][-1]["adjusted"],expected)

    def test_no_future_data_leak(self):
        data=seed()
        before=dashboard(data)
        data["tasks"][30]["actual"]=25
        after=dashboard(data)
        self.assertEqual(before["stats"][:3],after["stats"][:3])
        self.assertEqual(before["history"][30]["adjusted"],after["history"][30]["adjusted"])
        self.assertNotEqual(before["load"],after["load"])

    def test_input_and_concurrency(self):
        self.change("capacity",422,days=0)
        self.change("capacity",days=45)
        self.change("move",409,revision=1)
        self.assertEqual(self.plan()["moves"],[])
        self.change("restore",400,id=1)
        self.change("add",400,title=" ",kind="QA",owner="Kiran Shah",days=1)

    def test_cloud_adapter(self):
        with patch.dict(os.environ,{"HINDSIGHT_API_KEY":"test","HINDSIGHT_BASE_URL":"https://example.invalid"}), \
             patch("services.httpx.Client.post") as post:
            post.return_value.json.return_value={"success":True,"text":"Check the sandbox."}
            result=self.client.request("POST","/api/agent/sync",json={"revision":1})
            self.assertEqual(result.json()["count"],40)
            self.assertTrue(post.call_args_list[-2].args[0].endswith("/reflect"))
            self.assertEqual(post.call_args.kwargs["json"]["items"][0]["tags"],["lesson"])
        with patch.dict(os.environ,{"HINDSIGHT_API_KEY":"test","HINDSIGHT_BASE_URL":"https://example.invalid"}), \
             patch("services.httpx.post") as post:
            post.return_value.json.return_value={"results":[{"text":"Design revisions"}]}
            result=self.client.post("/api/agent/recall",json={"revision":1,"id":41})
            self.assertEqual(result.json()["facts"],["Design revisions"])
            self.assertEqual(post.call_args.kwargs["json"]["tags"],["Ravi Kumar","Frontend"])

    def test_live_help(self):
        def ask(q, memory=True):
            return self.client.post("/api/help",json={"message":q,"memory":memory}).json()["answer"]
        self.assertIn("38% over",ask("Will we fit?"))
        self.assertIn("within capacity",ask("Sprint status",False))
        self.assertIn("2.00×",ask("How does Ravi estimate frontend?"))
        self.assertIn("Checkout redesign",ask("Which tasks should move?"))
        self.change("move")
        self.assertIn("No tasks",ask("What should move?"))
        self.assertIn("1 day left",ask("Do we fit?"))
        self.assertEqual(self.client.post("/api/help",json={"message":"   "}).status_code,422)
        self.assertEqual(self.client.post("/api/help",json={"message":"x"*451}).status_code,422)

    def test_export(self):
        response=self.client.get("/source.zip")
        with zipfile.ZipFile(io.BytesIO(response.content)) as z:
            self.assertIsNone(z.testzip())
            self.assertIn("calibra/README.md",z.namelist())
            self.assertFalse(any("sqlite" in n or ".env" in n for n in z.namelist()))


if __name__=="__main__":
    unittest.main()
