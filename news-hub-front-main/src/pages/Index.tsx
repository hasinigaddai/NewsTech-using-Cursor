import { useQuery } from "@tanstack/react-query";
import { fetchArticles } from "@/lib/api";
import NewsCard from "@/components/NewsCard";
import { Zap, Loader2, AlertCircle } from "lucide-react";

const Index = () => {
  const {
    data: articles,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["articles"],
    queryFn: fetchArticles,
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-2.5 px-4 py-4">
          <Zap className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            News<span className="text-primary">Hub</span>
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {isLoading && (
          <div className="flex flex-col items-center justify-center gap-3 py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading articles…</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center gap-3 py-20">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="text-sm text-destructive">
              Failed to load articles. Make sure the backend server is running.
            </p>
          </div>
        )}

        {articles && articles.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-3 py-20">
            <p className="text-sm text-muted-foreground">
              No articles yet. Trigger a fetch from the backend to load news.
            </p>
          </div>
        )}

        {articles && articles.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <NewsCard key={article._id} article={article} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
