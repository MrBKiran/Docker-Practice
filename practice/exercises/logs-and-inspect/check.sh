want "answer.txt has the exit code" "docker ps -a shows Exited (code), and so does docker inspect -f '{{.State.ExitCode}}'. If you already replaced the container, lab reset brings the broken one back." eq "$(answer)" 42
want "orders is running" "Remove the old one with docker rm orders, then start it with the variable the log asks for." running orders
want "it runs from the same image" "Use the image orders:1.0." eq "$(insp orders '{{.Config.Image}}')" orders:1.0
want "its log says it is ready" "docker logs orders" has "$(docker logs orders 2>&1)" 'ready for region [a-z]+'
