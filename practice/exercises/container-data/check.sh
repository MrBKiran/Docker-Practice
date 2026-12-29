want "answer.txt names the right file" "docker diff old-notes lists it. If you already removed the container, lab reset brings it back." eq "$(answer)" /home/ideas/notes.txt
want "rescued.txt holds the notes" "docker cp old-notes:/home/ideas/notes.txt rescued.txt" file_has rescued.txt 'Idea 1'
want "old-notes is gone" "docker rm old-notes" gone old-notes
