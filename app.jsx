import { jsxDEV } from "react/jsx-dev-runtime";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { WebsimSocket, useQuery } from "@websim/use-query";
const room = new WebsimSocket();
const ProjectCard = ({ gem, views, onOpen }) => {
  return /* @__PURE__ */ jsxDEV(
    "div",
    {
      className: "project-card glass-effect rounded-2xl p-6 cursor-pointer group",
      onClick: () => onOpen(gem, views),
      children: [
        /* @__PURE__ */ jsxDEV("div", { className: "ai-badge inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium text-white mb-4", children: [
          /* @__PURE__ */ jsxDEV("span", { children: "\u{1F916}" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 15,
            columnNumber: 17
          }),
          "AI Score: ",
          gem.analysis?.score || "N/A"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 14,
          columnNumber: 13
        }),
        /* @__PURE__ */ jsxDEV("div", { className: "h-48 bg-gradient-to-br from-slate-800 to-slate-700 rounded-xl mb-4 flex items-center justify-center overflow-hidden", children: [
          /* @__PURE__ */ jsxDEV(
            "img",
            {
              src: `https://images.websim.com/v1/project/${gem.project_id}/600`,
              alt: gem.title,
              className: "w-full h-full object-cover group-hover:scale-110 transition-transform duration-300",
              onError: (e) => {
                e.target.style.display = "none";
                const nextEl = e.target.nextSibling;
                if (nextEl) nextEl.style.display = "flex";
              }
            },
            void 0,
            false,
            {
              fileName: "<stdin>",
              lineNumber: 21,
              columnNumber: 17
            }
          ),
          /* @__PURE__ */ jsxDEV("div", { className: "w-full h-full items-center justify-center text-6xl hidden", children: "\u{1F48E}" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 31,
            columnNumber: 17
          })
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 20,
          columnNumber: 13
        }),
        /* @__PURE__ */ jsxDEV("h3", { className: "text-xl font-bold mb-2 text-white group-hover:text-blue-400 transition-colors", children: gem.title }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 37,
          columnNumber: 13
        }),
        gem.description && /* @__PURE__ */ jsxDEV("p", { className: "text-gray-300 text-sm mb-4 line-clamp-2", children: gem.description }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 42,
          columnNumber: 17
        }),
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
              lineNumber: 49,
              columnNumber: 17
            }
          ),
          /* @__PURE__ */ jsxDEV("span", { className: "text-sm text-gray-300", children: [
            "@",
            gem.creator_username
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 54,
            columnNumber: 17
          })
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 48,
          columnNumber: 13
        }),
        views && views.length > 0 && /* @__PURE__ */ jsxDEV("div", { className: "flex items-center gap-2 mt-4 border-t border-gray-700 pt-4", children: [
          /* @__PURE__ */ jsxDEV("div", { className: "flex -space-x-2", children: views.slice(0, 5).map((view) => /* @__PURE__ */ jsxDEV(
            "img",
            {
              src: `https://images.websim.com/avatar/${view.username}`,
              alt: view.username,
              title: `Viewed by ${view.username}`,
              className: "w-6 h-6 rounded-full border-2 border-slate-800"
            },
            view.id,
            false,
            {
              fileName: "<stdin>",
              lineNumber: 62,
              columnNumber: 29
            }
          )) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 60,
            columnNumber: 21
          }),
          /* @__PURE__ */ jsxDEV("span", { className: "text-xs text-gray-400", children: views.length > 5 ? `+${views.length - 5} more viewers` : "recently viewed" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 71,
            columnNumber: 21
          })
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 59,
          columnNumber: 17
        })
      ]
    },
    void 0,
    true,
    {
      fileName: "<stdin>",
      lineNumber: 9,
      columnNumber: 9
    }
  );
};
function HiddenGemsDiscovery() {
  const [discoveryStatus, setDiscoveryStatus] = useState("idle");
  const [currentProject, setCurrentProject] = useState(null);
  const [modalData, setModalData] = useState(null);
  const [discoveredCount, setDiscoveredCount] = useState(0);
  const [totalScanned, setTotalScanned] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  const { data: hiddenGems, loading: loadingGems } = useQuery(room.collection("hidden_gems"));
  const { data: gemViews, loading: loadingViews } = useQuery(room.collection("gem_views"));
  useEffect(() => {
    window.websim.getCurrentUser().then(setCurrentUser);
  }, []);
  const viewsByGem = useMemo(() => {
    if (!gemViews) return {};
    return gemViews.reduce((acc, view) => {
      if (!acc[view.gem_id]) {
        acc[view.gem_id] = [];
      }
      acc[view.gem_id].push(view);
      return acc;
    }, {});
  }, [gemViews]);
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
  const discoverProjects = async () => {
    setDiscoveryStatus("scanning");
    setTotalScanned(0);
    const processedInThisRun = /* @__PURE__ */ new Set();
    try {
      const response = await fetch("/api/v1/projects?has_revision=true&posted=true&first=50&sort_by=updated_at");
      const data = await response.json();
      const projects = data.projects.data;
      for (let i = 0; i < projects.length; i++) {
        const { project, project_revision } = projects[i];
        setCurrentProject(project);
        setTotalScanned(i + 1);
        const existing = hiddenGems?.find((gem) => gem.project_id === project.id);
        if (existing || processedInThisRun.has(project.id)) {
          continue;
        }
        processedInThisRun.add(project.id);
        setDiscoveryStatus("analyzing");
        const analysis = await analyzeProject(project, project_revision);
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
          await new Promise((resolve) => setTimeout(resolve, 1e3));
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
        setDiscoveryStatus("scanning");
      }
    } catch (error) {
      console.error("Discovery failed:", error);
    }
    setDiscoveryStatus("idle");
    setCurrentProject(null);
  };
  const openProject = async (gem, views) => {
    setModalData({ gem, views: views || [] });
    if (currentUser) {
      const hasViewed = (viewsByGem[gem.id] || []).some((v) => v.user_id === currentUser.id);
      if (!hasViewed) {
        try {
          await room.collection("gem_views").create({
            gem_id: gem.id,
            user_id: currentUser.id,
            username: currentUser.username
          });
        } catch (e) {
          console.error("Failed to record view:", e);
        }
      }
    }
  };
  const closeModal = () => {
    setModalData(null);
  };
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && modalData) {
        closeModal();
      }
    };
    if (modalData) document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [modalData]);
  const sortedGems = useMemo(() => {
    if (!hiddenGems) return [];
    return [...hiddenGems].sort((a, b) => new Date(b.discovered_at) - new Date(a.discovered_at));
  }, [hiddenGems]);
  const loading = loadingGems || loadingViews;
  return /* @__PURE__ */ jsxDEV("div", { className: "min-h-screen p-6", children: [
    /* @__PURE__ */ jsxDEV("header", { className: "text-center mb-12", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "inline-flex items-center gap-3 mb-6", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center animate-float", children: /* @__PURE__ */ jsxDEV("span", { className: "text-2xl", children: "\u{1F48E}" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 247,
          columnNumber: 25
        }, this) }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 246,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("h1", { className: "text-5xl font-bold hero-text", children: "Hidden Gems" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 249,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 245,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("p", { className: "text-xl text-gray-300 max-w-2xl mx-auto", children: "AI-powered discovery of exceptional projects that deserve your support. Every tip helps creators continue building amazing experiences." }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 251,
        columnNumber: 17
      }, this),
      discoveryStatus !== "idle" && /* @__PURE__ */ jsxDEV("div", { className: "mt-8 max-w-md mx-auto glass-effect rounded-2xl p-6", children: [
        /* @__PURE__ */ jsxDEV("div", { className: `inline-flex items-center gap-3 px-4 py-2 rounded-full text-white font-medium mb-4 ${discoveryStatus === "scanning" ? "status-scanning" : discoveryStatus === "analyzing" ? "status-analyzing" : "status-found"}`, children: [
          /* @__PURE__ */ jsxDEV("div", { className: "w-3 h-3 rounded-full bg-white animate-pulse" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 263,
            columnNumber: 29
          }, this),
          discoveryStatus === "scanning" && "Scanning Projects...",
          discoveryStatus === "analyzing" && "AI Analyzing...",
          discoveryStatus === "found" && "Hidden Gem Found!"
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 259,
          columnNumber: 25
        }, this),
        currentProject && /* @__PURE__ */ jsxDEV("div", { className: "text-sm text-gray-300", children: [
          /* @__PURE__ */ jsxDEV("div", { children: [
            "Currently analyzing: ",
            /* @__PURE__ */ jsxDEV("span", { className: "text-white font-medium", children: currentProject.title }, void 0, false, {
              fileName: "<stdin>",
              lineNumber: 271,
              columnNumber: 59
            }, this)
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 271,
            columnNumber: 33
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            "Scanned: ",
            totalScanned,
            " projects"
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 272,
            columnNumber: 33
          }, this),
          /* @__PURE__ */ jsxDEV("div", { children: [
            "Discovered: ",
            discoveredCount,
            " gems"
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 273,
            columnNumber: 33
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 270,
          columnNumber: 29
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 258,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 244,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "text-center mb-12", children: /* @__PURE__ */ jsxDEV(
      "button",
      {
        onClick: discoverProjects,
        disabled: discoveryStatus !== "idle",
        className: "inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full font-semibold text-white hover:from-blue-700 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed animate-glow",
        children: [
          /* @__PURE__ */ jsxDEV("span", { className: "text-xl", children: "\u{1F50D}" }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 287,
            columnNumber: 21
          }, this),
          discoveryStatus === "idle" ? "Discover New Gems" : "Discovering..."
        ]
      },
      void 0,
      true,
      {
        fileName: "<stdin>",
        lineNumber: 282,
        columnNumber: 17
      },
      this
    ) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 281,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto mb-12", children: [
      /* @__PURE__ */ jsxDEV("div", { className: "glass-effect rounded-2xl p-6 text-center", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "text-3xl font-bold text-blue-400", children: hiddenGems?.length || 0 }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 295,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "text-gray-300", children: "Hidden Gems Found" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 296,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 294,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "glass-effect rounded-2xl p-6 text-center", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "text-3xl font-bold text-purple-400", children: totalScanned }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 299,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "text-gray-300", children: "Projects Scanned" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 300,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 298,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "glass-effect rounded-2xl p-6 text-center", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "text-3xl font-bold text-green-400", children: discoveredCount }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 303,
          columnNumber: 21
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "text-gray-300", children: "This Session" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 304,
          columnNumber: 21
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 302,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 293,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "max-w-7xl mx-auto", children: [
      /* @__PURE__ */ jsxDEV("h2", { className: "text-3xl font-bold mb-8 text-center", children: "\u{1F48E} Discovered Gems" }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 310,
        columnNumber: 17
      }, this),
      loading ? /* @__PURE__ */ jsxDEV("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8", children: [...Array(6)].map((_, i) => /* @__PURE__ */ jsxDEV("div", { className: "glass-effect rounded-2xl p-6 animate-pulse", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "h-48 bg-gray-700 rounded-xl mb-4" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 316,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "h-4 bg-gray-700 rounded mb-2" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 317,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("div", { className: "h-3 bg-gray-700 rounded w-2/3" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 318,
          columnNumber: 33
        }, this)
      ] }, i, true, {
        fileName: "<stdin>",
        lineNumber: 315,
        columnNumber: 29
      }, this)) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 313,
        columnNumber: 21
      }, this) : sortedGems.length > 0 ? /* @__PURE__ */ jsxDEV("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8", children: sortedGems.map((gem) => /* @__PURE__ */ jsxDEV(
        ProjectCard,
        {
          gem,
          views: viewsByGem[gem.id],
          onOpen: openProject
        },
        gem.id,
        false,
        {
          fileName: "<stdin>",
          lineNumber: 325,
          columnNumber: 28
        },
        this
      )) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 323,
        columnNumber: 21
      }, this) : /* @__PURE__ */ jsxDEV("div", { className: "text-center py-16", children: [
        /* @__PURE__ */ jsxDEV("div", { className: "text-6xl mb-4", children: "\u{1F50D}" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 335,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("h3", { className: "text-2xl font-bold mb-2", children: "No gems found yet" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 336,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV("p", { className: "text-gray-400", children: 'Click "Discover New Gems" to start the AI search!' }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 337,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 334,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 309,
      columnNumber: 13
    }, this),
    modalData && /* @__PURE__ */ jsxDEV("div", { className: "fixed inset-0 modal-backdrop z-40 flex items-center justify-center p-4", children: /* @__PURE__ */ jsxDEV("div", { className: "relative w-full max-w-6xl h-full max-h-[90vh] glass-effect rounded-2xl overflow-hidden flex flex-col", children: [
      /* @__PURE__ */ jsxDEV(
        "button",
        {
          onClick: closeModal,
          className: "absolute top-4 right-4 z-50 w-10 h-10 bg-red-500 rounded-full flex items-center justify-center text-white hover:bg-red-600 transition-colors",
          children: "\u2715"
        },
        void 0,
        false,
        {
          fileName: "<stdin>",
          lineNumber: 347,
          columnNumber: 25
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("div", { className: "tip-overlay relative z-20 p-4 text-center", children: /* @__PURE__ */ jsxDEV("div", { className: "flex flex-wrap items-center justify-center gap-3 text-white font-medium", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "text-2xl", children: "\u{1F4B0}" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 357,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("span", { children: "Tip in comments to support this project!" }, void 0, false, {
          fileName: "<stdin>",
          lineNumber: 358,
          columnNumber: 33
        }, this),
        /* @__PURE__ */ jsxDEV("span", { className: "text-sm bg-yellow-500 px-2 py-1 rounded font-bold text-black", children: [
          "Confirm receiver: @",
          modalData.gem.creator_username
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 359,
          columnNumber: 33
        }, this),
        modalData.views.length > 0 && /* @__PURE__ */ jsxDEV("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxDEV("div", { className: "flex -space-x-2", children: modalData.views.slice(0, 3).map((view) => /* @__PURE__ */ jsxDEV("img", { src: `https://images.websim.com/avatar/${view.username}`, alt: view.username, className: "w-6 h-6 rounded-full border-2 border-purple-300" }, view.id, false, {
            fileName: "<stdin>",
            lineNumber: 366,
            columnNumber: 49
          }, this)) }, void 0, false, {
            fileName: "<stdin>",
            lineNumber: 364,
            columnNumber: 41
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "text-xs", children: [
            modalData.views.length,
            " viewers"
          ] }, void 0, true, {
            fileName: "<stdin>",
            lineNumber: 369,
            columnNumber: 41
          }, this)
        ] }, void 0, true, {
          fileName: "<stdin>",
          lineNumber: 363,
          columnNumber: 38
        }, this)
      ] }, void 0, true, {
        fileName: "<stdin>",
        lineNumber: 356,
        columnNumber: 29
      }, this) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 355,
        columnNumber: 25
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "relative flex-grow z-10", children: /* @__PURE__ */ jsxDEV(
        "iframe",
        {
          src: `https://websim.com/p/${modalData.gem.project_id}`,
          className: "w-full h-full absolute inset-0",
          title: modalData.gem.title
        },
        void 0,
        false,
        {
          fileName: "<stdin>",
          lineNumber: 377,
          columnNumber: 29
        },
        this
      ) }, void 0, false, {
        fileName: "<stdin>",
        lineNumber: 376,
        columnNumber: 25
      }, this)
    ] }, void 0, true, {
      fileName: "<stdin>",
      lineNumber: 345,
      columnNumber: 21
    }, this) }, void 0, false, {
      fileName: "<stdin>",
      lineNumber: 344,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "<stdin>",
    lineNumber: 242,
    columnNumber: 9
  }, this);
}
const root = createRoot(document.getElementById("root"));
root.render(/* @__PURE__ */ jsxDEV(HiddenGemsDiscovery, {}, void 0, false, {
  fileName: "<stdin>",
  lineNumber: 391,
  columnNumber: 13
}));
