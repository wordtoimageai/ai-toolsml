import { 
  Sparkles, Image, Video, Code, MessageSquare, FileText, 
  Music, Brain, Briefcase, TrendingUp, Palette, Search 
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { tools } from "@/data/tools";

const AIToolCategories = () => {
  const countByCategory = (slug: string) =>
    tools.filter(t => t.category.toLowerCase() === slug).length;

  const popularCategories = [
    {
      icon: Sparkles,
      name: "AI Writing & Content",
      description: "Generate high-quality content, blog posts, articles, and marketing copy with advanced AI writing assistants powered by GPT-4 and Claude.",
      toolCount: countByCategory("writing"),
      slug: "writing"
    },
    {
      icon: Image,
      name: "AI Image & Design",
      description: "Create stunning visuals, artwork, and UI designs using Midjourney, Stable Diffusion, Adobe Firefly, and collaborative design tools.",
      toolCount: countByCategory("design"),
      slug: "design"
    },
    {
      icon: Video,
      name: "Video Editing & Production",
      description: "Edit, enhance, and create professional videos with AI-powered tools for cutting, effects, subtitles, and automated video generation.",
      toolCount: countByCategory("video"),
      slug: "video"
    },
    {
      icon: Code,
      name: "Developer Tools & Coding",
      description: "Accelerate development with AI code assistants, debugging tools, documentation generators, and automated testing solutions.",
      toolCount: countByCategory("coding"),
      slug: "coding"
    },
    {
      icon: MessageSquare,
      name: "Workflow Automation",
      description: "Automate repetitive tasks, connect apps, and build intelligent workflows without writing complex integration scripts.",
      toolCount: countByCategory("automation"),
      slug: "automation"
    },
    {
      icon: Brain,
      name: "Data & Analytics",
      description: "Analyze datasets, track trends, and uncover competitive market insights with AI-powered analytics platforms.",
      toolCount: countByCategory("data"),
      slug: "data"
    },
    {
      icon: Music,
      name: "Audio & Music Generation",
      description: "Create music, sound effects, voiceovers, and podcasts with AI audio synthesis and voice cloning technologies.",
      toolCount: countByCategory("audio"),
      slug: "audio"
    },
    {
      icon: Briefcase,
      name: "Business & Productivity",
      description: "Streamline operations, automate meeting notes, and boost productivity with AI-powered workspace and scheduling tools.",
      toolCount: countByCategory("productivity"),
      slug: "productivity"
    },
    {
      icon: Palette,
      name: "SEO & Content Strategy",
      description: "Optimize content for search engines, research keywords, and improve organic rankings with AI SEO tools.",
      toolCount: countByCategory("seo"),
      slug: "seo"
    },
    {
      icon: TrendingUp,
      name: "Marketing",
      description: "Optimize campaigns, personalize email copy, and improve conversion rates with AI marketing automation tools.",
      toolCount: countByCategory("marketing"),
      slug: "marketing"
    },
    {
      icon: FileText,
      name: "Sales & Outreach",
      description: "Analyze sales calls, personalize outreach sequences, and close deals faster with AI sales intelligence.",
      toolCount: countByCategory("sales"),
      slug: "sales"
    },
    {
      icon: Search,
      name: "Research & Search",
      description: "Synthesize information, verify sources with citations, and conduct faster research with AI search engines.",
      toolCount: countByCategory("research"),
      slug: "research"
    }
  ];

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-muted/30">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Explore AI Tools by Category
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            Browse our extensive collection of AI tools organized by use case and industry. Each category features carefully selected tools with detailed reviews, pricing information, and feature comparisons to help you find the perfect solution for your specific needs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularCategories.map((category, index) => (
            <Link 
              key={index}
              to={`/category/${category.slug}`}
              className="block group"
            >
              <Card className="h-full border-border/50 hover:border-primary/50 transition-all hover:shadow-lg">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                      <category.icon className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">
                          {category.name}
                        </h3>
                        <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                          {category.toolCount} tools
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {category.description}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-muted-foreground mb-4">
            Can't find what you're looking for? We're constantly adding new categories and tools.
          </p>
          <Link 
            to="/browse" 
            className="inline-flex items-center gap-2 text-primary hover:text-primary/80 font-semibold transition-colors"
          >
            View All Categories
            <Search className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default AIToolCategories;