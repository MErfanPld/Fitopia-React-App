#!/bin/sh
set -e
API_UPSTREAM="${API_UPSTREAM:-https://fitopiaapi.pythonanywhere.com}"
API_HOST="${API_HOST:-$(echo "$API_UPSTREAM" | sed -E 's|https?://||;s|/.*||')}"
sed -e "s|__API_UPSTREAM__|${API_UPSTREAM}|g" \
    -e "s|__API_HOST__|${API_HOST}|g" \
    /etc/nginx/conf.d/default.conf.template > /etc/nginx/conf.d/default.conf 2>/dev/null \
  || sed -e "s|__API_UPSTREAM__|${API_UPSTREAM}|g" \
         -e "s|__API_HOST__|${API_HOST}|g" \
         /etc/nginx/conf.d/default.conf > /tmp/default.conf \
     && mv /tmp/default.conf /etc/nginx/conf.d/default.conf
exec nginx -g 'daemon off;'
