import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRssXml } from './newsRssParser';

const SAMPLE_RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <item>
      <title>New harbor power station opens &amp; doubles capacity - The Hindu</title>
      <link>https://example.com/news/harbor-station</link>
      <pubDate>Sun, 06 Dec 2026 10:30:00 GMT</pubDate>
      <description><![CDATA[<a href="https://example.com/news/harbor-station">New harbor power station opens &amp; doubles capacity</a>]]></description>
      <source url="https://www.thehindu.com">The Hindu</source>
    </item>
    <item>
      <title><![CDATA[Global semiconductor output climbs 14%]]></title>
      <link>https://feeds.bbci.co.uk/news/world-1</link>
      <pubDate>Sun, 06 Dec 2026 09:00:00 GMT</pubDate>
      <description><![CDATA[Factories across Asia and Europe expanded wafer lines.]]></description>
    </item>
    <item>
      <title>Unsafe link should be ignored</title>
      <link>javascript:alert(1)</link>
    </item>
  </channel>
</rss>`;

test('parseRssXml extracts articles, strips HTML/Google source suffix, and filters unsafe URLs', () => {
  const articles = parseRssXml(SAMPLE_RSS, 'local', 'BBC News', 10);
  assert.equal(articles.length, 2);

  assert.equal(articles[0].title, 'New harbor power station opens & doubles capacity');
  assert.equal(articles[0].source, 'The Hindu');
  assert.equal(articles[0].url, 'https://example.com/news/harbor-station');
  assert.equal(articles[0].category, 'local');

  assert.equal(articles[1].title, 'Global semiconductor output climbs 14%');
  assert.equal(articles[1].source, 'BBC News');
  assert.equal(articles[1].summary, 'Factories across Asia and Europe expanded wafer lines.');
});

test('parseRssXml decodes double-encoded nbsp and suppresses Google News link bundle noise', () => {
  const googleXml = `<rss><channel><item>
    <title>Metro line opens - City Wire</title>
    <link>https://news.google.com/rss/articles/abc</link>
    <description>&lt;a href="https://news.google.com/rss/articles/abc"&gt;Metro line opens&lt;/a&gt;&amp;nbsp;&amp;nbsp;&lt;font color="#6f6f6f"&gt;City Wire&lt;/font&gt;</description>
    <source url="https://citywire.example">City Wire</source>
  </item></channel></rss>`;
  const articles = parseRssXml(googleXml, 'local', 'Local');
  assert.equal(articles.length, 1);
  assert.equal(articles[0].summary, '');
});
