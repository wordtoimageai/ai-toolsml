import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useWebMCP } from "use-webmcp-tool";
import { runWebMCPTool } from "@/lib/webmcp-telemetry";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AdvancedSEO from "@/components/AdvancedSEO";
import ToolCard from "@/components/ToolCard";
import Pagination from "@/components/Pagination";
import { ToolsGridSkeleton } from "@/components/LoadingStates";
import ItemListSchema from "@/components/ItemListSchema";
import Breadcrumb from "@/components/Breadcrumb";
import { PopularTags, FeaturedToolsLinks, CategoryLinks, ContextualCTA } from "@/components/InternalLinks";
import { getAllTools, searchTools } from "@/data/tools";
import { useUrlState } from "@/hooks/useUrlState";
import { usePrivacyAnalytics } from "@/hooks/usePrivacyAnalytics";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Search, X, Grid3X3, List, SlidersHorizontal } from "lucide-react";

const TOOLS_PER_PAGE = 24;

const categories = [
  { id: "all", label: "All Categories", value: "" },
  { id: "writing", label: "Writing", value: "Writing" },
  { id: "design", label: "Design", value: "Design" },
  { id: "coding", label: "Coding", value: "Coding" },
  { id: "marketing", label: "Marketing", value: "Marketing" },
  { id: "productivity", label: "Productivity", value: "Productivity" },
  { id: "video", label: "Video", value: "Video" },
  { id: "audio", label: "Audio", value: "Audio" },
  { id: "research", label: "Research", value: "Research" },
  { id: "data", label: "Data", value: "Data" },
  { id: "automation", label: "Automation", value: "Automation" },
  { id: "sales", label: "Sales", value: "Sales" },
  { id: "social", label: "Social", value: "Social" },
  { id: "seo", label: "SEO", value: "SEO" },
];

const sortOptions = [
  { label: "Best Match", value: "rating" },
  { label: "Most Popular", value: "popularity" },
  { label: "Newest First", value: "name" },
  { label: "Category", value: "category" },
  { label: "Pricing", value: "pricing" },
];

const pricingFilters = [
  { id: "all", label: "All Pricing" },
  { id: "free", label: "Free" },
  { id: "freemium", label: "Freemium" },
  { id: "paid", label: "Paid" },
  { id: "subscription", label: "Subscription" },
];

// Kept outside the component so the browser-agent tools register once.
const EMPTY_INPUT_SCHEMA = { type: "object", properties: {}, additionalProperties: false } as const;
const READ_ONLY = { readOnlyHint: true } as const;
const FILTER_INPUT_SCHEMA = {
  type: "object",
  properties: {
    search: { type: "string", description: "Search text; an empty string clears the search." },
    category: { type: "string", enum: categories.map((c) => c.id), description: "Category to show; all removes the category filter." },
    pricing: { type: "string", enum: pricingFilters.map((p) => p.id), description: "Pricing model to show; all removes the pricing filter." },
    sort: { type: "string", enum: sortOptions.map((s) => s.value), description: "Sort order of the list." },
  },
  additionalProperties: false,
} as const;

const BrowseTools = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const { search, category, sort, page, updateSearch, updateCategory, updateSort, updatePage, clearFilters } = useUrlState();
  const { trackEvent } = usePrivacyAnalytics();
  const [localSearch, setLocalSearch] = useState(search);
  const [pricingFilter, setPricingFilter] = useState("all");
  const [, setSearchParams] = useSearchParams();

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== search) {
        updateSearch(localSearch);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  const allTools = getAllTools();

  const filteredTools = useMemo(() => {
    let tools = search ? searchTools(search) : allTools;

    if (category) {
      tools = tools.filter(tool => 
        tool.category.toLowerCase() === category.toLowerCase()
      );
    }

    if (pricingFilter !== "all") {
      tools = tools.filter(tool => 
        tool.pricing.toLowerCase() === pricingFilter.toLowerCase()
      );
    }

    // Sort tools
    switch (sort) {
      case "rating":
        tools = [...tools].sort((a, b) => b.rating - a.rating);
        break;
      case "popularity":
        tools = [...tools].sort((a, b) => b.reviewCount - a.reviewCount);
        break;
      case "category":
        tools = [...tools].sort((a, b) => a.category.localeCompare(b.category));
        break;
      case "pricing":
        const pricingOrder = { free: 0, freemium: 1, paid: 2 };
        tools = [...tools].sort((a, b) => 
          (pricingOrder[a.pricing.toLowerCase() as keyof typeof pricingOrder] || 2) - 
          (pricingOrder[b.pricing.toLowerCase() as keyof typeof pricingOrder] || 2)
        );
        break;
      case "name":
      default:
        tools = [...tools].sort((a, b) => a.title.localeCompare(b.title));
        break;
    }

    return tools;
  }, [allTools, search, category, sort, pricingFilter]);

  const totalPages = Math.ceil(filteredTools.length / TOOLS_PER_PAGE);
  const paginatedTools = filteredTools.slice(
    (page - 1) * TOOLS_PER_PAGE,
    page * TOOLS_PER_PAGE
  );

  const handleVisitTool = (tool: typeof allTools[0]) => {
    trackEvent({ event_type: 'tool_visit', event_data: { toolId: tool.id, toolName: tool.title } });
    window.open(tool.website, '_blank', 'noopener,noreferrer');
  };

  // One action for the browser-agent tool: checks every value first, then
  // applies search, category and sort together so no partial change is left.
  const applyFilters = (input: { search?: unknown; category?: unknown; pricing?: unknown; sort?: unknown }) => {
    if (input.search !== undefined && typeof input.search !== "string") throw new Error("search must be text.");
    if (input.category !== undefined && !categories.some((c) => c.id === input.category)) {
      throw new Error(`Unknown category; expected one of ${categories.map((c) => c.id).join(", ")}.`);
    }
    if (input.pricing !== undefined && !pricingFilters.some((p) => p.id === input.pricing)) {
      throw new Error(`Unknown pricing; expected one of ${pricingFilters.map((p) => p.id).join(", ")}.`);
    }
    if (input.sort !== undefined && !sortOptions.some((s) => s.value === input.sort)) {
      throw new Error(`Unknown sort; expected one of ${sortOptions.map((s) => s.value).join(", ")}.`);
    }
    const nextSearch = input.search as string | undefined;
    const nextCategory = input.category as string | undefined;
    const nextSort = input.sort as string | undefined;
    if (nextSearch !== undefined || nextCategory !== undefined || nextSort !== undefined) {
      setSearchParams((previous) => {
        const params = new URLSearchParams(previous);
        if (nextSearch !== undefined) {
          if (nextSearch) params.set("q", nextSearch);
          else params.delete("q");
        }
        if (nextCategory !== undefined) {
          if (nextCategory !== "all") params.set("category", nextCategory);
          else params.delete("category");
        }
        if (nextSort !== undefined) params.set("sort", nextSort);
        params.delete("page");
        return params;
      });
    }
    if (nextSearch !== undefined) setLocalSearch(nextSearch);
    if (input.pricing !== undefined) setPricingFilter(input.pricing as string);
  };

  useWebMCP({
    name: "list_shown_tools",
    description: "List the AI tools currently shown on the Browse page, respecting the active search, filters, sort and page.",
    inputSchema: EMPTY_INPUT_SCHEMA,
    annotations: READ_ONLY,
    execute: () =>
      runWebMCPTool("list_shown_tools", () => {
        if (isLoading) return "The tool list is still loading; try again in a moment.";
        if (paginatedTools.length === 0) return "No tools match the current filters.";
        const lines = paginatedTools.map((tool) => `${tool.id}: ${tool.title} (${tool.category}, ${tool.pricing})`);
        return `${filteredTools.length} tools match; page ${page} of ${totalPages}.\n${lines.join("\n")}`;
      }),
  });

  useWebMCP({
    name: "filter_tools",
    description: "Change which AI tools the Browse page shows by search text, category, pricing and sort order. Omitted values stay as they are.",
    inputSchema: FILTER_INPUT_SCHEMA,
    execute: (input: { search?: string; category?: string; pricing?: string; sort?: string }) =>
      runWebMCPTool("filter_tools", () => {
        applyFilters(input);
        return "Filters updated. Use list_shown_tools to read the result.";
      }),
  });

  const activeFiltersCount = [search, category, pricingFilter !== "all"].filter(Boolean).length;

  const breadcrumbItems = [
    { label: "Home", href: "/" },
    { label: "Browse All Tools" }
  ];

  const seoTitle = category 
    ? `Browse ${category} AI Tools - Complete Directory | ToolsML`
    : "Browse All AI Tools - Complete Directory | ToolsML";
  
  const seoDescription = category
    ? `Explore our complete collection of ${category} AI tools. Filter by pricing, features, and more. Find the perfect AI tool for your needs.`
    : `Explore ${allTools.length}+ AI tools in our complete directory. Filter by category, pricing, and features. Find the perfect AI tool for your needs.`;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="pt-20">
          <ToolsGridSkeleton />
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <AdvancedSEO 
        title={seoTitle}
        description={seoDescription}
        keywords="AI tools directory, browse AI tools, AI software, machine learning tools, artificial intelligence applications"
        url="/browse"
        pageType="homepage"
      />
      <ItemListSchema 
        items={paginatedTools}
        listName="All AI Tools Directory"
        listDescription={`Complete directory of ${allTools.length}+ AI tools and software applications`}
      />
      
      <Header />
      
      <main className="pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Breadcrumb items={breadcrumbItems} />
          
          {/* Page Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 text-foreground" style={{ fontFamily: 'Instrument Serif, serif' }}>
              Browse All AI Tools
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Explore our complete directory of {allTools.length}+ AI tools. Filter, search, and find the perfect tool for your needs.
            </p>
          </div>

          {/* Filters Section */}
          <div className="bg-card border border-border rounded-xl p-6 mb-8 shadow-sm">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search tools by name, feature, or use case..."
                  value={localSearch}
                  onChange={(e) => setLocalSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Category Filter */}
              <Select value={category || "all"} onValueChange={(val) => updateCategory(val === "all" ? "" : val)}>
                <SelectTrigger className="w-full lg:w-48">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Pricing Filter */}
              <Select value={pricingFilter} onValueChange={setPricingFilter}>
                <SelectTrigger className="w-full lg:w-40">
                  <SelectValue placeholder="Pricing" />
                </SelectTrigger>
                <SelectContent>
                  {pricingFilters.map((pricing) => (
                    <SelectItem key={pricing.id} value={pricing.id}>
                      {pricing.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Sort */}
              <Select value={sort || "rating"} onValueChange={updateSort}>
                <SelectTrigger className="w-full lg:w-40">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  {sortOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Active Filters & View Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-4 border-t border-border">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {filteredTools.length} tools found
                </span>
                
                {activeFiltersCount > 0 && (
                  <>
                    <span className="text-border">|</span>
                    {search && (
                      <Badge variant="secondary" className="gap-1">
                        Search: {search}
                        <X className="w-3 h-3 cursor-pointer" onClick={() => { setLocalSearch(""); updateSearch(""); }} />
                      </Badge>
                    )}
                    {category && (
                      <Badge variant="secondary" className="gap-1">
                        {category}
                        <X className="w-3 h-3 cursor-pointer" onClick={() => updateCategory("")} />
                      </Badge>
                    )}
                    {pricingFilter !== "all" && (
                      <Badge variant="secondary" className="gap-1">
                        {pricingFilter}
                        <X className="w-3 h-3 cursor-pointer" onClick={() => setPricingFilter("all")} />
                      </Badge>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => { clearFilters(); setPricingFilter("all"); setLocalSearch(""); }}>
                      Clear all
                    </Button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  aria-label="List view"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Tools Grid/List */}
          {paginatedTools.length === 0 ? (
            <div className="text-center py-20">
              <SlidersHorizontal className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-xl font-semibold mb-2">No tools found</h3>
              <p className="text-muted-foreground mb-6">
                Try adjusting your filters or search terms
              </p>
              <Button onClick={() => { clearFilters(); setPricingFilter("all"); setLocalSearch(""); }}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <div className={viewMode === 'grid' 
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              : "flex flex-col gap-4"
            }>
              {paginatedTools.map((tool) => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  onVisit={() => handleVisitTool(tool)}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          <Pagination 
            currentPage={page}
            totalPages={totalPages}
            onPageChange={updatePage}
          />

          {/* Category Quick Links for SEO */}
          <section className="mt-16 pt-12 border-t border-border">
            <CategoryLinks showAll={true} className="mb-12" />
          </section>

          {/* Popular Tags */}
          <section className="mt-12">
            <PopularTags maxItems={25} />
          </section>

          {/* Featured Tools */}
          <section className="mt-12">
            <FeaturedToolsLinks maxItems={8} />
          </section>

          {/* CTA */}
          <section className="mt-12">
            <ContextualCTA context="homepage" />
          </section>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default BrowseTools;
