st() { insp "$1" '{{.State.Status}}'; }
want "made is created and was never started" "Use docker create instead of docker run." eq "$(st made)" created
want "busy is running" "Give it a command that takes a while, such as sleep 3600, and use -d." eq "$(st busy)" running
want "frozen is paused" "Start it like busy, then docker pause frozen." eq "$(st frozen)" paused
want "finished has exited" "Give it a command that ends by itself." eq "$(st finished)" exited
want "finished ended with exit code 0" "A container that you stop by force ends with another code. Let its command finish." eq "$(insp finished '{{.State.ExitCode}}')" 0
