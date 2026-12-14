# Search registration and inquiry acceptance (2026-12-14)

- Public search audit checks seven canonical HTML pages, structured data, Naver HTML ownership tag, sitemap, robots, llms, admin noindex and HTTP redirect. A successful audit is not proof of indexing.
- Submit https://cfinder.co.kr/sitemap.xml in the verified HTTPS property in Naver Search Advisor and Google Search Console. Google URL Inspection and Naver web page collection requests require signed-in owners. Sitemap is preferred for this static informational site; no fabricated news/RSS content.
- Existing search referral classification records coarse channels only, not impressions or exact queries. Use verified console performance reports for actual impressions, clicks and indexing.
- The production inquiry job runs once on the authorized first push attempt, with synthetic name and example.invalid email. It tests the public form and actual storage acknowledgement, never reads private production inquiries. Do not automatically retry an uncertain write. Admin should locate the displayed QA marker and delete the synthetic inquiry after confirming it.
- The recurring private admin QA now bridges actual public form input into an isolated shared fixture, checks the realtime admin alert, row, inquiry details and deletion. No production auth changes, no rules changes.
