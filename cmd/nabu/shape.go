package main

import (
	"strings"

	"github.com/gitt510/nabu/internal/api"
)

// renderBody writes a task's title as markdown, for reading, with its desc
// under it as written and the reason a canceled task was closed. An empty desc
// or section is left out.
func renderBody(t api.Task) string {
	var b strings.Builder
	b.WriteString("# " + t.Title + "\n")
	if d := strings.TrimRight(t.Desc, "\n"); d != "" {
		b.WriteString("\n" + d + "\n")
	}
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
	return b.String()
}
