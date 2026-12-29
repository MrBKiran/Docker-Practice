want "version.json is the daemon's answer" "Save the answer of http://localhost/version as version.json." file_has version.json '"ApiVersion"'
want "the container built-by-api exists" "POST to /containers/create?name=built-by-api with the image and the command as JSON." exists built-by-api
want "it has run" "Creating doesn't start it. POST to /containers/built-by-api/start." \
  differ "$(insp built-by-api '{{.State.StartedAt}}')" "0001-01-01T00:00:00Z"
want "it printed its line" "The command should be echo with the text: hello from the API" \
  has "$(docker logs built-by-api 2>&1)" 'hello from the API'
