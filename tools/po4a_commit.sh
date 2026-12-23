#!/usr/bin/env bash

tools/translate.sh --no-translations || exit 1
git add translations
git commit -m "po4a"
git log -1 @
