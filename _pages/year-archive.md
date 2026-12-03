---
layout: single
title: "Research publications"
permalink: /posts/
excerpt: "Papers and doctoral research by Kedma Hamelberg and co-authors, with publication details and links, organised by year."
author_profile: false
---

Browse the papers, conference work and dissertation listed on my [Google Scholar profile]({{ site.data.scholar.profile_url | escape }}). Each entry links to its publication record. [Subscribe to the feed]({{ '/feed.xml' | relative_url }}) for updates.

{% assign by_year = site.data.scholar.publications | group_by: "year" | sort: "name" | reverse %}
{% for group in by_year %}
<h2>{{ group.name | default: 'Year unavailable' | escape }}</h2>
{% for paper in group.items %}
{% assign scheme = paper.url | slice: 0, 8 %}
<article id="paper-{{ paper.title | slugify }}">
  <h3>{% if scheme == 'https://' %}<a href="{{ paper.url | escape }}">{{ paper.title | escape }}</a>{% else %}{{ paper.title | escape }}{% endif %}</h3>
  <p>{{ paper.authors | escape }}{% if paper.venue != empty %}<br>{{ paper.venue | escape }}{% endif %}</p>
</article>
{% endfor %}
{% endfor %}

{% if site.posts.size > 0 %}
<h2>Posts</h2>
<ul>{% for post in site.posts %}
  <li><a href="{{ post.url | relative_url }}">{{ post.title | escape }}</a> · {{ post.date | date: "%-d %B %Y" }}</li>
{% endfor %}</ul>
{% endif %}
