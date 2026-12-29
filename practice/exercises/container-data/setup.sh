docker run --name old-notes alpine:3.25 sh -c 'mkdir -p /home/ideas; echo "Idea 1: put the notes in a volume next time" > /home/ideas/notes.txt; echo x > /tmp/scrap'
