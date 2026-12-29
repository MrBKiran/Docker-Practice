## 1
`printf 'old-key' | docker secret create api_key_v1 -` reads the value from the input.
## 2
`--secret source=api_key_v1,target=api_key` chooses the name of the file.
## 3
`docker service update --secret-rm api_key_v1 --secret-add source=api_key_v2,target=api_key reader`
