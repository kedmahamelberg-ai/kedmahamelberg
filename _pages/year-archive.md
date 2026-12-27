---
layout: single
title: "Research publications"
permalink: /posts/
excerpt: "Kedma Hamelberg’s papers and dissertation on CEO communication during war, brand decisions about inclusion and the role of emojis in sustainability messages."
last_modified_at: 2026-12-27
author_profile: false
---

Who speaks for a company during a crisis, and how does that choice affect what people do next? In [Finding the Right Voice](https://doi.org/10.1177/07439156241230910), my co-authors and I analysed 236,119 tweets about the Russia–Ukraine war. Messages from CEOs drew more engagement than messages from brand accounts. In an experiment with 608 participants, we also tested how the choice of spokesperson affected support for campaigns to help US citizens or Ukrainian civilians.

My dissertation, [Voices in Action](https://dare.uva.nl/id/aaef5c5d-409b-4dd1-b508-75292b44bae4), brings that work together with studies of how consumers respond to brands’ decisions about inclusion and how emojis shape responses to sustainability messages. [Read a summary of the three studies](/defense/).

The records below link to [Google Scholar]({{ site.data.scholar.profile_url | escape }}). [Subscribe to publication updates]({{ '/feed.xml' | relative_url }}).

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
