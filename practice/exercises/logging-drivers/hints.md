## 1
`--log-driver <name>` chooses the driver, and `--log-opt <name>=<value>` sets an option. You can use it more than once.
## 2
The two options are `max-size` and `max-file`.
## 3
The driver that keeps nothing is called `none`. An error message goes to the second output channel, so save it with `2> error.txt`.
