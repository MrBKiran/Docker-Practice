mkdir -p t/css && echo 'body { color: teal }' > t/css/main.css && echo 'MIT' > t/LICENSE
tar -C t -czf theme.tar.gz css LICENSE && rm -r t
