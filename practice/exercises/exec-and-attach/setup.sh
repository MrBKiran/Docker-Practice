docker run -d --name vault alpine:3.25 sh -c 'mkdir /vault; echo "Nothing to see here." > /vault/readme.txt; echo "The secret word is: starboard" > /vault/.note; exec sleep 86400'
