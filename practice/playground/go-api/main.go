package main

import (
	"fmt"
	"log"
	"net/http"
	"os"
	"runtime"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		host, _ := os.Hostname()
		fmt.Fprintf(w, "Hello from %s on %s/%s\n", host, runtime.GOOS, runtime.GOARCH)
	})
	log.Println("Listening on port 8000")
	log.Fatal(http.ListenAndServe(":8000", nil))
}
