.PHONY: install dev build start lint clean

# CardForge is a single Next.js app: the UI and the /api/generate
# backend route run together in one process. There is no separate
# frontend/backend split to start independently.

install:
	npm install

dev: install
	npm run dev

build: install
	npm run build

start:
	npm run start

lint:
	npm run lint

clean:
	rm -rf .next
