import os
import platform

names = dict(l.rstrip().split("=", 1) for l in open("/etc/os-release") if "=" in l)
print("Python", platform.python_version(), "on", names["PRETTY_NAME"].strip('"'))
