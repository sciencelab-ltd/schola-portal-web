error_page 404 /404.html;

# cloudflared sends /api to the API. A request that lands here is a routing mistake, not a page.
location ~ ^/api(?:/|$) {
    error_page 404 @api_misrouted;
    return 404;
}

location @api_misrouted {
    default_type application/problem+json;
    return 404 '{"title":"Not Found","status":404,"detail":"/api reached the static file server"}';
}

location = /manifest.webmanifest {
    # Missing from the MIME types shipped with Nginx.
    types { }
    default_type application/manifest+json;
}

location / {
    # Astro writes /lich as lich.html.
    try_files $uri $uri.html $uri/index.html =404;
}
