sum() { docker volume inspect "$1" >/dev/null 2>&1 && docker run --rm -v "$1:/d:ro" alpine:3.25 sh -c 'cd /d && find . -type f | sort | xargs cat | sha256sum; find . | sort | sha256sum'; }
want "backup.tar.gz is in this folder" "Mount this folder into the container and write the file there." is_file backup.tar.gz
want "it holds the orders" "tar -tzf backup.tar.gz lists what is inside." has "$(tar -tzf backup.tar.gz 2>/dev/null)" 'orders/3\.txt'
want "shop-data is untouched" "lab reset brings it back." filled "$(sum shop-data)"
want "shop-data-copy holds the same files" "If they're one folder too deep, pack with -C /data and a dot at the end." eq "$(sum shop-data-copy)" "$(sum shop-data)"
