"""Run from the repository root with python -m unittest discover -s backend/tests."""
import unittest
from unittest.mock import AsyncMock, patch

import httpx

from backend import main


class ResearchAPI(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client = httpx.AsyncClient(
            transport=httpx.ASGITransport(app=main.app), base_url="http://test"
        )
        self.addAsyncCleanup(self.client.aclose)

    async def test_health(self):
        res = await self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "running")

    async def test_bounds(self):
        for query in ["q=x", "q=%20%20", "q=abc&limit=31", "q=abc&limit=0"]:
            res = await self.client.get("/api/researchers/search?" + query)
            self.assertEqual(res.status_code, 422)

    @patch.object(main, "OPENALEX_API_KEY", None)
    async def test_unconfigured_search(self):
        res = await self.client.get("/api/researchers/search?q=robotics")
        self.assertEqual(res.status_code, 503)

    @patch.object(main, "OPENALEX_API_KEY", "test-value")
    async def test_results_and_partial_failure(self):
        async def upstream(client, endpoint, params):
            if endpoint == "authors":
                self.assertEqual(params["per_page"], 2)
                self.assertEqual(params["search"], "Taylor")
                return {"results": [
                    {"id": "https://openalex.org/A1", "display_name": "Lee Taylor",
                     "last_known_institutions": [{"display_name": "Test University"}]},
                    {"id": "https://openalex.org/A2", "display_name": "S. Taylor"}
                ]}
            self.assertEqual(endpoint, "works")
            if params["filter"].endswith("A2"):
                raise httpx.ReadTimeout("upstream timed out")
            self.assertEqual(params["filter"], "authorships.author.id:A1")
            return {"results": [{"display_name": "Motion planning", "publication_year": 2025}]}

        with patch.object(main, "openalex_get", side_effect=upstream):
            res = await self.client.get("/api/researchers/search?q=Taylor&limit=2")
        self.assertEqual(res.status_code, 200)
        first, second = res.json()["results"]
        self.assertEqual(first["primary_institution"], "Test University")
        self.assertEqual(first["publications"][0]["title"], "Motion planning")
        self.assertEqual(second["publications"], [])
        self.assertNotIn("test-value", res.text)

    @patch.object(main, "OPENALEX_API_KEY", "test-value")
    async def test_upstream_error_is_sanitized(self):
        req = httpx.Request("GET", "https://example.org/?api_key=test-value")
        bad = httpx.Response(429, text="test-value", request=req)
        failure = httpx.HTTPStatusError("test-value", request=req, response=bad)
        with patch.object(main, "openalex_get", new=AsyncMock(side_effect=failure)):
            res = await self.client.get("/api/researchers/search?q=Taylor")
        self.assertEqual(res.status_code, 429)
        self.assertNotIn("test-value", res.text)

    async def test_entrypoint(self):
        res = await self.client.get("/")
        self.assertEqual(res.status_code, 200)
        if (main.web_root / "index.html").is_file():
            self.assertIn('id="root"', res.text)
            self.assertIn("/assets/", res.text)
        else:
            self.assertEqual(res.json()["status"], "running")
