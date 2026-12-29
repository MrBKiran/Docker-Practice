back() { local i n; for i in $(seq 30); do for n in 1 2 3; do [ "$(docker exec "node$n" docker node ls --format '{{.Status}} {{.ManagerStatus}}' 2>/dev/null | grep -cE '^Ready (Leader|Reachable)')" = 3 ] && return; done; sleep 1; done; return 1; }
want "answer.txt names the new leader" "After you stopped node1, one of the other two took over: node2 or node3." has "$(answer)" '^node[23]$'
want "no-majority.txt has the error message" "With two of three managers gone, docker node ls gives an error. Save it with 2> no-majority.txt" file_has no-majority.txt 'does not have a leader|deadline exceeded|quorum|not online'
want "all three managers are back" "docker start node1 node2 node3, then give them a moment." back
