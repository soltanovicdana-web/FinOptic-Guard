import { Layout } from "../components/layout";
import { DropZone } from "../components/drop-zone";
import { ScoreMeters } from "../components/score-meters";
import { IssueList } from "../components/issue-list";

export default function Dashboard() {
  return (
    <Layout>
      <div className="p-8 max-w-6xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Security Dashboard</h1>
          <p className="text-muted-foreground">Monitor and mitigate vulnerabilities locally.</p>
        </header>

        <DropZone />
        <ScoreMeters />
        <IssueList />
      </div>
    </Layout>
  );
}