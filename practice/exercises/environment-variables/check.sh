want "http://localhost:8080 says Welcome aboard, in teal" "Check the spelling of GREETING and COLOR, and publish port 8000 of the container on 8080." \
  page http://localhost:8080 'teal.*Welcome aboard<'
want "greeter.env exists" "Create the file here, one NAME=value on each line." is_file greeter.env
want "http://localhost:8081 says Good evening, in purple" "If you see quotes on the page, take them out of the env file." \
  page http://localhost:8081 'purple.*[">]Good evening<'
want "both use the same image" "Start both from greeter:1.0." eq "$(insp greeter-1 '{{.Image}}')" "$(insp greeter-2 '{{.Image}}')"
