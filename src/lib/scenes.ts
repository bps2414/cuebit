/** Scenes are downloaded whole before they show, so nobody watches one buffering. */
const files = new Map<string, Promise<string>>()

export function loadScene(url: string): Promise<string> {
  let job = files.get(url)
  if (!job) {
    job = fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`scene ${res.status}`)
      return URL.createObjectURL(await res.blob())
    })
    files.set(url, job)
    job.catch(() => files.delete(url))
  }
  return job
}

export function dropScenes() {
  for (const job of files.values()) void job.then(URL.revokeObjectURL, () => {})
  files.clear()
}
