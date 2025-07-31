import { jsxDEV } from "react/jsx-dev-runtime";
import React, { useState, useEffect, useCallback, useRef } from "react";
import { createRoot } from "react-dom/client";
import { WebsimSocket, useQuery } from "@websim/use-query";
const room = new WebsimSocket();
function HiddenGemsDiscovery() {
  const [discoveryStatus, setDiscoveryStatus] = useState("idle");
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [currentProject, setCurrentProject] = useState(null);
  const [modalProject, setModalProject] = useState(null);
  const [discoveredCount, setDiscoveredCount] = useState(0);
  const [totalScanned, setTotalScanned] = useState(0);
  const [suggestionUrl, setSuggestionUrl] = useState("");
  const [suggestionStatus, setSuggestionStatus] = useState({ loading: false, message: null, type: null });
  const isDiscoveringRef = useRef(isDiscovering);
  const hiddenGemsRef = useRef();
  useEffect(() => {
    isDiscoveringRef.current = isDiscovering;
  }, [isDiscovering]);
  const { data: hiddenGems, loading } = useQuery(room.query("SELECT id, project_id FROM public.hidden_gems"));
  const { data: fullHiddenGems, loading: fullGemsLoading } = useQuery(room.query("SELECT * FROM public.hidden_gems ORDER BY discovered_at DESC"));
  useEffect(() => {
    hiddenGemsRef.current = hiddenGems;
  }, [hiddenGems]);
  const analyzeProject = async (project, revision) => {
    try {
      const completion = await websim.chat.completions.create({
        messages: [
          {
            role: "system",
            content: `You are an AI that identifies promising web projects that deserve funding support. 
                        Analyze projects based on:
                        - Innovation and creativity
                        - Technical complexity
                        - User value potential
                        - Development effort evident
                        - Uniqueness in the ecosystem
                        
                        Return JSON with: { worthy: boolean, score: 0-100, reasons: [string array], category: string }`
          },
          {
            role: "user",
            content: `Analyze this project:
                        Title: ${project.title}
                        Description: ${project.description || "No description"}
                        Stats: ${project.stats.views} views, ${project.stats.likes} likes, ${project.stats.comments} comments
                        Version: ${revision?.version || "N/A"}
                        Posted: ${project.posted ? "Yes" : "No"}
                        Created: ${project.created_at}`
          }
        ],
        json: true
      });
      return JSON.parse(completion.content);
    } catch (error) {
      console.error("AI analysis failed:", error);
      return { worthy: false, score: 0, reasons: ["Analysis failed"], category: "unknown" };
    }
  };
  useEffect(() => {
    let isCancelled = false;
    const deepSearch = async () => {
      if (!isDiscoveringRef.current) {
        setDiscoveryStatus("idle");
        setCurrentProject(null);
        return;
      }
      setDiscoveryStatus("scanning");
      let cursor = null;
      const projectApiUrl = "/api/v1/projects?has_revision=true&posted=true&first=50&sort_by=updated_at";
      while (!isCancelled && isDiscoveringRef.current) {
        try {
          const url = `${projectApiUrl}${cursor ? `&cursor=${cursor}` : ""}`;
          const response = await fetch(url);
          if (isCancelled || !isDiscoveringRef.current) return;
          if (!response.ok) {
            console.error(`API Error: ${response.status}`);
            await new Promise((resolve) => setTimeout(resolve, 3e4));
            continue;
          }
          const data = await response.json();
          const projects = data.projects.data;
          const nextCursor = data.projects.next_cursor;
          for (const { project, project_revision } of projects) {
            if (isCancelled || !isDiscoveringRef.current) break;
            setCurrentProject(project);
            setTotalScanned((prev) => prev + 1);
            const isAlreadyDiscovered = hiddenGemsRef.current?.some((gem) => gem.project_id === project.id);
            if (isAlreadyDiscovered) {
              continue;
            }
            setDiscoveryStatus("analyzing");
            const analysis = await analyzeProject(project, project_revision);
            if (isCancelled || !isDiscoveringRef.current) return;
            if (analysis.worthy && analysis.score >= 70) {
              await room.collection("hidden_gems").create({
                project_id: project.id,
                title: project.title,
                description: project.description,
                creator_username: project.created_by.username,
                creator_avatar: project.created_by.avatar_url,
                stats: project.stats,
                analysis,
                discovered_at: (/* @__PURE__ */ new Date()).toISOString(),
                version: project_revision?.version || 1
              });
              setDiscoveredCount((prev) => prev + 1);
              setDiscoveryStatus("found");
              await new Promise((resolve) => setTimeout(resolve, 1500));
            }
            setDiscoveryStatus("scanning");
            await new Promise((resolve) => setTimeout(resolve, 500));
          }
          if (nextCursor) {
            cursor = nextCursor;
          } else if (isDiscoveringRef.current) {
            setDiscoveryStatus("idle");
            await new Promise((resolve) => setTimeout(resolve, 6e4));
            cursor = null;
            if (isDiscoveringRef.current) {
              setDiscoveryStatus("scanning");
            }
          }
        } catch (error) {
          console.error("Discovery loop error:", error);
          await new Promise((resolve) => setTimeout(resolve, 1e4));
        }
      }
      setDiscoveryStatus("idle");
      setCurrentProject(null);
    };
    if (isDiscovering) {
      deepSearch();
    }
    return () => {
      isCancelled = true;
    };
  }, [isDiscovering]);
  useEffect(() => {
    if (!loading && !isDiscovering && (!hiddenGems || hiddenGems.length === 0)) {
      setTimeout(() => {
        if (!hiddenGemsRef.current || hiddenGemsRef.current.length === 0) {
          setIsDiscovering(true);
        }
      }, 2e3);
    }
  }, [loading, hiddenGems, isDiscovering]);
  const toggleDiscovery = () => {
    setIsDiscovering((prev) => {
      const nextState = !prev;
      if (nextState) {
        setTotalScanned(0);
        setDiscoveredCount(0);
      }
      return nextState;
    });
  };
  const openProject = (gem) => {
    setModalProject(gem);
  };
  const closeModal = () => {
    setModalProject(null);
  };
  const handleSuggestionSubmit = async (event) => {
    event.preventDefault();
    setSuggestionStatus({ loading: true, message: null, type: null });
    try {
      const projectId = suggestionUrl.split("/").pop();
      const response = await fetch(`/api/v1/projects/${projectId}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch project: ${response.status}`);
      }
      const project = await response.json();
      const analysis = await analyzeProject(project, project.revisions[0]);
      if (analysis.worthy && analysis.score >= 70) {
        await room.collection("hidden_gems").create({
          project_id: project.id,
          title: project.title,
          description: project.description,
          creator_username: project.created_by.username,
          creator_avatar: project.created_by.avatar_url,
          stats: project.stats,
          analysis,
          discovered_at: (/* @__PURE__ */ new Date()).toISOString(),
          version: project.revisions[0].version || 1
        });
        setSuggestionStatus({ loading: false, message: "Gem suggested successfully!", type: "success" });
      } else {
        setSuggestionStatus({ loading: false, message: "This project does not qualify as a gem.", type: "error" });
      }
    } catch (error) {
      console.error("Error suggesting gem:", error);
      setSuggestionStatus({ loading: false, message: "Failed to suggest gem. Please try again.", type: "error" });
    }
  };
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && modalProject) {
        closeModal();
      }
    };
    if (modalProject) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalProject]);
  return /* @__PURE__ */ jsxDEV("div", { className: "min-h-screen p-6", children: [
    /* @__PURE__ */ jsxDEV("header", { className: "text-center mb-12", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "inline-flex items-center gap-3 mb-6", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center animate-float", children: /* @__PURE__ */ jsxDEV("span", { className: "text-2xl", children: "\u{1F48E}" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 258,
          columnNumber: 25
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 257,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "text-5xl font-bold hero-text", children: "Hidden Gems" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 260,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 256,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "text-xl text-gray-300 max-w-2xl mx-auto", children: "AI-powered discovery of exceptional projects that deserve your support. Every tip helps creators continue building amazing experiences." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 262,
        columnNumber: 17
      }, this),
      isDiscovering && /* @__PURE__ */ jsxDEV("div", { className: "mt-8 max-w-md mx-auto glass-effect rounded-2xl p-6", children: [
        /* @__PURE__ */ jsxDEV("div", { className: `inline-flex items-center gap-3 px-4 py-2 rounded-full text-white font-medium mb-4 ${discoveryStatus === "scanning" ? "status-scanning" : discoveryStatus === "analyzing" ? "status-analyzing" : "status-found"}`, children: [
          /* @__PURE__ */ jsxDEV("div", { className: "w-3 h-3 rounded-full bg-white animate-pulse" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 274,
            columnNumber: 29
          }, this),
          discoveryStatus === "scanning" && "Scanning Projects...",
          discoveryStatus === "analyzing" && "AI Analyzing...",
          discoveryStatus === "found" && "Hidden Gem Found!"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 270,
          columnNumber: 25
        }, this),
        currentProject && /* @__PURE__ */ jsxDEV("div", { className: "text-sm text-gray-300", children: [
          /* @__PURE__ */ jsxDEV("div", { children: [
            "Currently scanning: ",
            /* @__PURE__ */ jsxDEV("span", { className: "text-white font-medium", children: currentProject.title }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 282,
              columnNumber: 58
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 282,
            columnNumber: 33
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            "Projects Scanned: ",
            totalScanned
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 283,
            columnNumber: 33
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            "Gems Found: ",
            discoveredCount
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 284,
            columnNumber: 33
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 281,
          columnNumber: 29
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 269,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 255,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "text-center mb-12", children: /* @__PURE__ */ jsxDEV(
      "button",
      {
        onClick: toggleDiscovery,
        className: `inline-flex items-center gap-3 px-8 py-4 rounded-full font-semibold text-white transition-all duration-300 animate-glow ${isDiscovering ? "bg-gradient-to-r from-red-600 to-yellow-600 hover:from-red-700 hover:to-yellow-700" : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"}`,
        children: [
          /* @__PURE__ */ jsxDEV("span", { className: "text-xl", children: isDiscovering ? "\u{1F6D1}" : "\u{1F50D}" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 299,
            columnNumber: 21
          }, this),
          isDiscovering ? "Stop Discovery" : "Start Discovering Gems"
        ]
      },
      void 0,
      true,
      {
        fileName: "<stdin>",
        lineNumber: 293,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 292,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "max-w-xl mx-auto mb-12 glass-effect rounded-2xl p-8 text-center", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "text-2xl font-bold mb-4", children: "Know a Gem? Help the AI Discover It!" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 306,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "text-gray-300 mb-6", children: "Paste a Websim project URL below. The AI will analyze it and, if it qualifies, add it to our gallery." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 307,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("form", { onSubmit: handleSuggestionSubmit, className: "flex flex-col sm:flex-row items-center gap-4", children: [
        /* @__PURE__ */ jsxDEV(
          "input",
          {
            type: "text",
            value: suggestionUrl,
            onChange: (e) => setSuggestionUrl(e.target.value),
            placeholder: "https://websim.com/p/your-project-id",
            className: "flex-grow w-full px-4 py-3 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition",
            disabled: suggestionStatus.loading
          },
          void 0,
          false,
          {
            fileName: "<stdin>",
            lineNumber: 311,
            columnNumber: 21
          },
          this
        ),
        /* @__PURE__ */ jsxDEV(
          "button",
          {
            type: "submit",
            className: "w-full sm:w-auto bg-gradient-to-r from-green-500 to-teal-500 text-white font-semibold px-6 py-3 rounded-lg hover:from-green-600 hover:to-teal-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed",
            disabled: suggestionStatus.loading || !suggestionUrl,
            children: suggestionStatus.loading ? /* @__PURE__ */ jsxDEV("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxDEV("div", { className: "w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 326,
                columnNumber: 33
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: "Analyzing..." }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 327,
                columnNumber: 33
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 325,
              columnNumber: 29
            }, this) : "Suggest Gem"
          },
          void 0,
          false,
          {
            fileName: "<stdin>",
            lineNumber: 319,
            columnNumber: 21
          },
          this
        )
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 310,
        columnNumber: 17
      }, this),
      suggestionStatus.message && /* @__PURE__ */ jsxDEV("div", { className: `mt-4 text-sm font-medium p-3 rounded-lg ${suggestionStatus.type === "success" ? "bg-green-500/20 text-green-300" : suggestionStatus.type === "error" ? "bg-red-500/20 text-red-300" : "bg-blue-500/20 text-blue-300"}`, children: suggestionStatus.message }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 335,
        columnNumber: 22
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 305,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "glass-effect rounded-2xl p-6 text-center", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "text-3xl font-bold text-blue-400", children: fullHiddenGems?.length || 0 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 348,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "text-gray-300", children: "Total Gems Found" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 349,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 347,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "glass-effect rounded-2xl p-6 text-center", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "text-3xl font-bold text-purple-400", children: totalScanned }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 352,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "text-gray-300", children: "Scanned This Session" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 353,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 351,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "glass-effect rounded-2xl p-6 text-center", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "text-3xl font-bold text-green-400", children: discoveredCount }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 356,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "text-gray-300", children: "Found This Session" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 357,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 355,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 346,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "max-w-7xl mx-auto", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "text-3xl font-bold mb-8 text-center", children: "\u{1F48E} Discovered Gems" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 363,
        columnNumber: 17
      }, this),
      fullGemsLoading ? /* @__PURE__ */ jsxDEV("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8", children: [...Array(6)].map((_, i) => /* @__PURE__ */ jsxDEV("div", { className: "glass-effect rounded-2xl p-6 animate-pulse", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "h-48 bg-gray-700 rounded-xl mb-4" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 369,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "h-4 bg-gray-700 rounded mb-2" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 370,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "h-3 bg-gray-700 rounded w-2/3" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 371,
          columnNumber: 33
        }, this)
      ] }, i, true, {
        fileName: "<stdin>",
        lineNumber: 368,
        columnNumber: 29
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 366,
        columnNumber: 21
      }, this) : fullHiddenGems?.length > 0 ? /* @__PURE__ */ jsxDEV("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8", children: fullHiddenGems.map((gem) => /* @__PURE__ */ jsxDEV(
        "div",
        {
          className: "project-card glass-effect rounded-2xl p-6 cursor-pointer group",
          onClick: () => openProject(gem),
          children: [
            /* @__PURE__ */ jsxDEV("div", { className: "ai-badge inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium text-white mb-4", children: [
              /* @__PURE__ */ jsxDEV("span", { children: "\u{1F916}" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 385,
                columnNumber: 37
              }, this),
              "AI Score: ",
              gem.analysis?.score || "N/A"
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 384,
              columnNumber: 33
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "h-48 bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl mb-4 flex items-center justify-center overflow-hidden", children: [
              /* @__PURE__ */ jsxDEV(
                "img",
                {
                  src: `https://images.websim.com/v1/project/${gem.project_id}/600`,
                  alt: gem.title,
                  className: "w-full h-full object-cover group-hover:scale-110 transition-transform duration-300",
                  onError: (e) => {
                    e.target.style.display = "none";
                    e.target.nextSibling.style.display = "flex";
                  }
                },
                void 0,
                false,
                {
                  fileName: "<stdin>",
                  lineNumber: 391,
                  columnNumber: 37
                },
                this
              ),
              /* @__PURE__ */ jsxDEV("div", { className: "w-full h-full items-center justify-center text-6xl hidden", children: "\u{1F48E}" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 400,
                columnNumber: 37
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 390,
              columnNumber: 33
            }, this),
            /* @__PURE__ */ jsxDEV("h3", { className: "text-xl font-bold mb-2 text-white group-hover:text-blue-400 transition-colors", children: gem.title }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 406,
              columnNumber: 33
            }, this),
            gem.description && /* @__PURE__ */ jsxDEV("p", { className: "text-gray-300 text-sm mb-4 line-clamp-2", children: gem.description }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 411,
              columnNumber: 37
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "flex items-center gap-3 mb-4", children: [
              /* @__PURE__ */ jsxDEV(
                "img",
                {
                  src: `https://images.websim.com/avatar/${gem.creator_username}`,
                  alt: gem.creator_username,
                  className: "w-8 h-8 rounded-full"
                },
                void 0,
                false,
                {
                  fileName: "<stdin>",
                  lineNumber: 418,
                  columnNumber: 37
                },
                this
              ),
              /* @__PURE__ */ jsxDEV("span", { className: "text-sm text-gray-300", children: [
                "@",
                gem.creator_username
              ] }, void 0, true, {
                fileName: "<stdin>",
                lineNumber: 423,
                columnNumber: 37
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 417,
              columnNumber: 33
            }, this),
            /* @__PURE__ */ jsxDEV("div", { className: "flex items-center justify-between text-sm text-gray-400", children: [
              /* @__PURE__ */ jsxDEV("span", { children: [
                "\u{1F441} ",
                gem.stats?.views || 0
              ] }, void 0, true, {
                fileName: "<stdin>",
                lineNumber: 428,
                columnNumber: 37
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: [
                "\u2764\uFE0F ",
                gem.stats?.likes || 0
              ] }, void 0, true, {
                fileName: "<stdin>",
                lineNumber: 429,
                columnNumber: 37
              }, this),
              /* @__PURE__ */ jsxDEV("span", { children: [
                "\u{1F4AC} ",
                gem.stats?.comments || 0
              ] }, void 0, true, {
                fileName: "<stdin>",
                lineNumber: 430,
                columnNumber: 37
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 427,
              columnNumber: 33
            }, this),
            gem.analysis?.reasons && /* @__PURE__ */ jsxDEV("div", { className: "mt-4 text-xs text-gray-400", children: [
              /* @__PURE__ */ jsxDEV("div", { className: "font-medium text-blue-400 mb-1", children: "Why it's special:" }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 436,
                columnNumber: 41
              }, this),
              /* @__PURE__ */ jsxDEV("div", { children: gem.analysis.reasons[0] }, void 0, false, {
                fileName: "<stdin>",
                lineNumber: 437,
                columnNumber: 41
              }, this)
            ] }, void 0, true, {
              fileName: "<stdin>",
              lineNumber: 435,
              columnNumber: 37
            }, this)
          ]
        },
        gem.id,
        true,
        {
          fileName: "<stdin>",
          lineNumber: 378,
          columnNumber: 29
        },
        this
      )) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 376,
        columnNumber: 21
      }, this) : /* @__PURE__ */ jsxDEV("div", { className: "text-center py-16", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "text-6xl mb-4", children: "\u{1F50D}" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 445,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "text-2xl font-bold mb-2", children: "No gems found yet" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 446,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "text-gray-400", children: 'Click "Start Discovering Gems" to begin the AI search!' }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 447,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 444,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 362,
      columnNumber: 13
    }, this),
    modalProject && /* @__PURE__ */ jsxDEV("div", { className: "fixed inset-0 modal-backdrop z-50 flex items-center justify-center p-4", children: /* @__PURE__ */ jsxDEV("div", { className: "relative w-full max-w-6xl h-full max-h-[90vh] glass-effect rounded-2xl overflow-hidden flex flex-col", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "tip-overlay relative z-20 p-4 text-center", children: /* @__PURE__ */ jsxDEV("div", { className: "inline-flex items-center gap-3 text-white font-medium", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "text-2xl", children: "\u{1F4B0}" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 459,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: "Tip in comments section to help support this project" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 460,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "text-sm bg-yellow-500 px-2 py-1 rounded font-bold text-black", children: [
          "Always confirm receiver username: @",
          modalProject.creator_username
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 461,
          columnNumber: 33
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 458,
        columnNumber: 29
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 457,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV(
        "button",
        {
          onClick: closeModal,
          className: "absolute top-4 right-4 z-30 w-10 h-10 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition-colors",
          children: "\u2715"
        },
        void 0,
        false,
        {
          fileName: "<stdin>",
          lineNumber: 468,
          columnNumber: 25
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("div", { className: "relative flex-grow z-10", children: /* @__PURE__ */ jsxDEV(
        "iframe",
        {
          src: `https://websim.com/p/${modalProject.project_id}`,
          className: "w-full h-full absolute inset-0",
          title: modalProject.title
        },
        void 0,
        false,
        {
          fileName: "<stdin>",
          lineNumber: 477,
          columnNumber: 29
        },
        this
      ) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 476,
        columnNumber: 25
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 455,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 454,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 253,
    columnNumber: 9
  }, this);
}
const root = createRoot(document.getElementById("root"));
root.render(/* @__PURE__ */ jsxDEV(HiddenGemsDiscovery, {}, void 0, false, {
  fileName: "<stdin>",
  lineNumber: 491,
  columnNumber: 13
}));
