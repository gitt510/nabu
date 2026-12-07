package main

import (
	"strings"

	"github.com/gitt510/nabu/internal/api"
)

// renderBody writes a task's title as markdown, for reading, with the reason
// a canceled task was closed and the text of its memo under it. An empty
// section is left out.
func renderBody(t api.Task, memo []string) string {
	var b strings.Builder
	b.WriteString("# " + t.Title + "\n")
	section := func(heading string, lines []string) {
		if len(lines) == 0 {
			return
		}
		b.WriteString("\n## " + heading + "\n\n")
		for _, l := range lines {
			b.WriteString("- " + l + "\n")
		}
	}
	section("Why canceled", t.WhyCanceled)
	section("Memo", memo)
	return b.String()
}
