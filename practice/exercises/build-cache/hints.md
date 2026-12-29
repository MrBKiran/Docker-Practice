## 1
Docker checks the steps from top to bottom. From the first one that changed, everything below runs again.
## 2
Put the step that rarely changes above the one that changes often.
## 3
`docker build --no-cache` runs every step again.
