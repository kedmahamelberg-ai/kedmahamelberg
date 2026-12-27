"""Run from the repository root against Jekyll's output or a live-site snapshot."""
import os
import unittest
from html.parser import HTMLParser
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urljoin, urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree as ET

from scripts import update_scholar

ROOT = "https://kedmahamelberg.com"
SITE = Path(os.environ.get("SITE_DIR", "_site"))
# Keep the list independent of the build so a deleted redirect fails the test.
RETIRED = [
    "/assets/kedma_hamelberg_cv_may2025_general.pdf",
    "/assets/kedma_hamelberg_cv_june2025.pdf",
    "/assets/kedma_hamelberg_cv_july2025.pdf",
    "/assets/kedma_hamelberg_cv_august2025.pdf",
    "/assets/kedma_hamelberg_cv_aug_2025.docx",
    "/assets/kedma_hamelberg_cv_aug2025.docx",
    "/assets/kedma_hamelberg_cv_august2025.docx",
    "/assets/files/kedma-hamelberg-cv-2026.docx",
]


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.url = ROOT + path
        self.links, self.canonicals, self.redirects, self.papers = [], [], [], []
        self.robots = []
        self.feed((SITE / path.lstrip("/") / "index.html").read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "a" and attrs.get("href"):
            self.links.append(urljoin(self.url, attrs["href"]))
        if tag == "link" and "canonical" in attrs.get("rel", "").split():
            self.canonicals.append(attrs.get("href"))
        if tag == "meta" and attrs.get("http-equiv", "").lower() == "refresh":
            self.redirects.append(attrs.get("content"))
        if tag == "meta" and attrs.get("name", "").lower() in ("robots", "googlebot"):
            self.robots.extend(attrs["content"].lower().replace(",", " ").split())
        if tag == "article" and attrs.get("id", "").startswith("paper-"):
            self.papers.append(self.url + "#" + attrs["id"])


class SearchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.urls = [loc.text for loc in ET.parse(SITE / "sitemap.xml").findall("*/{*}loc")]

    def test_sitemap(self):
        robots = RobotFileParser()
        robots.parse((SITE / "robots.txt").read_text().splitlines())
        self.assertEqual(len(self.urls), len(set(self.urls)))
        for path in ("/", "/cv/", "/about/", "/posts/", "/research/"):
            self.assertIn(ROOT + path, self.urls)
        self.assertNotIn(ROOT + "/feed.xml", self.urls)
        for url in self.urls:
            with self.subTest(url=url):
                self.assertTrue(url.startswith(ROOT + "/"))
                self.assertTrue(robots.can_fetch("Googlebot", url))
                route = urlsplit(url).path
                if route.endswith("/"):
                    page = Page(route)
                    self.assertEqual(page.canonicals, [url])
                    self.assertFalse(page.redirects)
                    self.assertFalse({"noindex", "none"} & set(page.robots))
                    for link in page.links:
                        self.assertNotIn(link.removesuffix("/").removeprefix(ROOT), RETIRED)

    def test_cv(self):
        downloads = [url for url in Page("/cv/").links if url.endswith(".pdf")]
        self.assertEqual(len(downloads), 1)
        pdf = downloads[0]
        self.assertIn(pdf, self.urls)
        self.assertIn(pdf, Page("/about/").links)
        self.assertEqual([url for url in self.urls if "cv" in url.lower() and url.endswith(".pdf")], [pdf])
        self.assertTrue((SITE / urlsplit(pdf).path.lstrip("/")).read_bytes().startswith(b"%PDF-"))
        for path in RETIRED:
            with self.subTest(path=path):
                self.assertNotIn(ROOT + path, self.urls)
                self.assertNotIn(ROOT + path + "/", self.urls)
                stub = Page(path + "/")
                self.assertEqual(stub.canonicals, [ROOT + "/cv/"])
                self.assertEqual(stub.redirects, ["0;url=" + ROOT + "/cv/"])
                self.assertIn(ROOT + "/cv/", stub.links)

    def test_publications(self):
        archive = Page("/posts/")
        for source in ("/", "/research/"):
            self.assertIn(archive.url, Page(source).links)
        self.assertTrue(archive.papers)
        self.assertEqual(len(archive.papers), len(set(archive.papers)))
        feed = ET.parse(SITE / "feed.xml")
        self.assertEqual(feed.find("{*}link[@rel='alternate']").get("href"), archive.url)
        targets = [link.get("href") for link in feed.findall("{*}entry/{*}link[@rel='alternate']")]
        self.assertCountEqual([url for url in targets if url.startswith(archive.url + "#paper-")],
                              archive.papers)


class ScholarTests(unittest.TestCase):
    def test_incomplete_refresh_preserves_published_records(self):
        with patch.dict(os.environ, {"SERPAPI_KEY": "test"}), \
                patch.object(update_scholar, "OUTPUT_PATH") as output, \
                patch.object(update_scholar, "fetch_serpapi") as fetch:
            for articles in ([], [{"title": " "}]):
                fetch.return_value = {"articles": articles}
                self.assertEqual(update_scholar.main(), 0)
                output.open.assert_not_called()
