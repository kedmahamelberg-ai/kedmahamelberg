# Search identity and image discovery

Kedma Hamelberg’s identity is anchored at https://kedmahamelberg.com/#person. The Observatory and The Brief are distinct organizations and websites connected to her as creator/founder, not alternate profiles of the person. Original research authors and source reporting are not reassigned to Kedma.

Only existing public biographical facts and photos are used. No image licenses or photographer credits are invented. Keep the stable person ID and existing image addresses when updating the site. Personal image metadata is in _data/page_images.json and the photo sitemap; project identity metadata is in config/search-identity.json.

After deployment, submit the sitemaps in Google Search Console and request indexing for the personal homepage, /about/, /photos/, and the two project about pages. Google controls crawling, ranking and image selection; structured data does not guarantee a ranking or a knowledge panel. No paid SEO service is required.

## CV and publications

Keep `/cv/` stable. All retired Word and PDF addresses lead to that page. Replace the single PDF at `cv_download` in place when possible. If the file path must change, update `_config.yml`, add a legacy-cv page at the old path and include that address in `RETIRED` in `_tests/test_search.py`. Never publish a second copy of the file at a historical address.

The human-readable publication list lives at `/posts/`. The Atom feed at `/feed.xml` is for subscribers. Its paper links must resolve to entries in the archive. Keep the feed and retired links outside the search sitemap. Google may report these as excluded.

Run `python3 -m unittest discover -s _tests -v` after building the site. The checks read `_site` by default, or a published snapshot specified by `SITE_DIR`. They check the output and do not predict which URLs Google will index.
