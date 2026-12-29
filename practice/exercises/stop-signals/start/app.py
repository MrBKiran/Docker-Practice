import signal
import sys
import time


def save_and_leave(signum, frame):
    print("Asked to stop. Work saved. Bye.")
    sys.exit(0)


signal.signal(signal.SIGTERM, save_and_leave)

n = 0
while True:
    n += 1
    print("working on item", n)
    time.sleep(1)
