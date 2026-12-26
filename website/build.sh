#!/bin/sh
# Puts the website, which is the app with demo data, in the folder site
set -e
cd "$(dirname "$0")/.."
rm -rf site
cp -r frontend site
cp -r website/* site/
rm site/build.sh
sed -i.bak 's|</head>|<link rel="stylesheet" href="website.css"><script type="module" src="website.js"></script></head>|' site/index.html
rm site/index.html.bak
