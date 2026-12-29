give_up() { local i; for i in $(seq 30); do [ "$(insp flaky '{{.State.Status}}')" = exited ] && return; sleep 1; done; return 1; }
want "flaky restarts after a failure, 3 times at most" "Remove it and run it again with --restart on-failure:3" \
  eq "$(insp flaky '{{.HostConfig.RestartPolicy.Name}}:{{.HostConfig.RestartPolicy.MaximumRetryCount}}')" on-failure:3
want "Docker gave up on flaky" "Its command should end with an exit code other than 0." give_up
want "flaky was restarted 3 times" "Its command has to fail each time: sh -c 'echo trying; sleep 1; exit 1'" eq "$(insp flaky '{{.RestartCount}}')" 3
want "steady is running" "docker run -d --name steady ... nginx:alpine" running steady
want "steady comes back unless you stopped it" "One policy is made for exactly this." eq "$(insp steady '{{.HostConfig.RestartPolicy.Name}}')" unless-stopped
