import platform

sales = {"Mon": 120, "Tue": 95, "Wed": 143}

print("Sales report")
print("Made with Python", platform.python_version())
print("Total:", sum(sales.values()))
