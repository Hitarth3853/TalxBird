import { JobCreationWorkspace } from "../components/JobCreationWorkspace"

export default function ImportJobCreationPage() {
  return (
    <JobCreationWorkspace 
      mode="import" 
      initialMessage="Upload your document below, and I'll parse it into the form." 
      triggerUploadOnMount={true}
    />
  )
}
