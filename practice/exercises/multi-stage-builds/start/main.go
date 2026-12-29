package main

import (
	"fmt"
	"log"
	"net/http"
)

func main() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprintln(w, "Small and complete.")
	})
	log.Println("Listening on port 8000")
	log.Fatal(http.ListenAndServe(":8000", nil))
}
