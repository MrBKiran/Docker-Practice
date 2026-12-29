## 1
Each finding has a name, such as `WorkdirRelativePath`. The reference has a page for each, with a good and a bad example.
## 2
A password has no place in `ENV` or `ARG`. The app doesn't need it here, so take the line out.
## 3
`CMD` in list form is `CMD ["sh", "run.sh"]`. `MAINTAINER` becomes `LABEL org.opencontainers.image.authors=...`.
