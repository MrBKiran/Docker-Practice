## 1
`docker exec node2 docker node ls` has a column called MANAGER STATUS. A new election takes a few seconds.
## 2
Error messages go to the second output channel: `docker exec node3 docker node ls 2> no-majority.txt`. It can take half a minute until the error comes.
## 3
`docker start node1 node2`, then wait and look at `docker node ls` again.
