---
title: "Contact Us"
seo_title: "Report a Map Mistake or Send Us Your Idea"
description: "Report a mistake on the map, a problem with the quiz, or an idea for a new mode."
permalink: /contact/
needs_email: true
sitemap: false
---

{% if site.contact_email and site.contact_email != "" %}Did you find a mistake, or do you have an idea for the quiz? Write to us at [{{ site.contact_email }}](mailto:{{ site.contact_email }}).

These details help us find a problem:

- Your device and browser, such as Chrome on an Android phone
- The mode and the region you played
- What you clicked, what happened, and what you expected

{% else %}Our email address is not public yet. Please check this page again later.{% endif %}
