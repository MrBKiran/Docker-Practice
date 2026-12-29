want "answer.txt has the secret word" "Look in /vault inside the container, hidden files included, and write only the word." eq "$(answer)" starboard
want "/vault/visited exists in the container" "Create it inside vault: touch /vault/visited" docker exec vault test -e /vault/visited
want "vault is still running" "Start it again with docker start vault" running vault
