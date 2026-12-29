Managers have to agree on everything, and for that more than half of them must be there. `node1`, `node2` and `node3` form a swarm with three managers, and `node1` is the leader. See what happens when some of them fail.

1. Stop the leader: `docker stop node1`. Ask `node2` who leads now, and write the name of the new leader into `answer.txt`.
2. Stop a second manager. Now ask the last one for `docker node ls`, and save the error message as `no-majority.txt`.
3. Start both machines again and wait until all three managers are back.

**Done when** you have both files, and all three are reachable again.

Docs: [Raft consensus in swarm mode](https://docs.docker.com/engine/swarm/raft/), [Administer and maintain a swarm](https://docs.docker.com/engine/swarm/admin_guide/)
