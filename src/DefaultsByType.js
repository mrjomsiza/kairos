// src/builder/defaults/DEFAULTS_BY_TYPE.js

export const DEFAULTS_BY_TYPE = {
    Text: {
      versions: {
        v1: {
          props: { text: "", variant: "p", className: "" },
          styles: {
            color: "#ffffff",
            lineHeight: "1.35",
            letterSpacing: "0px",
            align: "left",
            maxWidth: "100%",
            margin: "0",
            opacity: 1,
            background: "transparent",
            padding: "0",
            radius: "0",
            border: "0px solid transparent",
            blur: "0px",
          },
        },
      },
      latest: "v1",
    },
  
    Button: {
      versions: {
        v1: {
          props: { text: "Click", href: "", onClick: null, className: "" },
          styles: {
            width: "fit-content",
            padding: "12px 16px",
            radius: "14px",
            fontSize: "14px",
            fontWeight: 800,
            color: "#ffffff",
            background: "linear-gradient(110deg, #ff4fd8 0%, #7c5cff 45%, #29b6ff 100%)",
            border: "1px solid rgba(255,255,255,0.35)",
            shadow: "0 10px 25px rgba(124, 92, 255, 0.20)",
            align: "center",
            disabled: false,
          },
        },
      },
      latest: "v1",
    },
  
    Stack: {
      versions: {
        v1: {
          props: { className: "" },
          styles: {
            width: "100%",
            height: "320px",
            padding: "12px",
            margin: "0",
            radius: "24px",
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.22)",
            blur: "0px",
            shadow: "none",
            overflow: "hidden",
          },
        },
      },
      latest: "v1",
    },
  
    Card: {
      versions: {
        v1: {
          props: { title: "", subtitle: "", className: "" },
          styles: {
            width: "100%",
            padding: "16px",
            radius: "22px",
            background: "rgba(0,0,0,0.16)",
            border: "1px solid rgba(255,255,255,0.22)",
            shadow: "none",
            hoverLift: "-1px",
            hoverGlow: "0 10px 25px rgba(124, 92, 255, 0.14)",
            hoverBorder: "1px solid rgba(255,255,255,0.30)",
          },
        },
      },
      latest: "v1",
    },
  
    Column: {
      versions: {
        v1: {
          props: { className: "" },
          styles: {
            width: "100%",
            gap: "12px",
            padding: "0px",
            align: "stretch",
            justify: "flex-start",
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.0)",
            radius: "0px",
            hoverLift: "0px",
            hoverGlow: "none",
            hoverBorder: "1px solid rgba(255,255,255,0.0)",
          },
        },
      },
      latest: "v1",
    },
  
    Container: {
      versions: {
        v1: {
          props: { className: "" },
          styles: {
            width: "100%",
            maxWidth: "1100px",
            padding: "0px",
            align: "stretch",
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.0)",
            radius: "0px",
            hoverLift: "0px",
            hoverGlow: "none",
            hoverBorder: "1px solid rgba(255,255,255,0.0)",
          },
        },
      },
      latest: "v1",
    },
  
    Row: {
      versions: {
        v1: {
          props: { className: "" },
          styles: {
            width: "100%",
            gap: "12px",
            padding: "0px",
            align: "center",
            justify: "flex-start",
            wrap: "wrap",
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.0)",
            radius: "0px",
            hoverLift: "0px",
            hoverGlow: "none",
            hoverBorder: "1px solid rgba(255,255,255,0.0)",
          },
        },
      },
      latest: "v1",
    },
  
    Section: {
      versions: {
        v1: {
          props: { className: "" },
          styles: {
            direction: "column",
            gap: "12px",
            padding: "18px",
            radius: "24px",
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.0)",
            align: "stretch",
            justify: "flex-start",
            width: "100%",
            minHeight: "auto",
            hoverLift: "0px",
            hoverGlow: "none",
            hoverBorder: "1px solid rgba(255,255,255,0.0)",
          },
        },
      },
      latest: "v1",
    },
  
    Grid: {
      versions: {
        v1: {
          props: { className: "" },
          styles: {
            columns: 3,
            gap: "12px",
            padding: "0px",
            width: "100%",
            align: "stretch",
            minItemWidth: "220px",
            radius: "0px",
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.0)",
            hoverLift: "0px",
            hoverGlow: "none",
            hoverBorder: "1px solid rgba(255,255,255,0.0)",
          },
        },
      },
      latest: "v1",
    },
  
    Image: {
      versions: {
        v1: {
          props: { src: "", alt: "", className: "" },
          styles: {
            width: "100%",
            height: "220px",
            radius: "18px",
            objectFit: "cover",
            opacity: 1,
            border: "1px solid rgba(255,255,255,0.18)",
            shadow: "none",
            background: "rgba(255,255,255,0.06)",
          },
        },
      },
      latest: "v1",
    },
  
    NavigationBar: {
      versions: {
        v1: {
          props: { brand: "Brand", links: [], action: null, className: "" },
          styles: {
            width: "100%",
            padding: "12px 16px",
            radius: "22px",
            background: "rgba(255,255,255,0.10)",
            border: "1px solid rgba(255,255,255,0.22)",
            blur: "12px",
          },
        },
      },
      latest: "v1",
    },
  
    Footer: {
      versions: {
        v1: {
          props: { brand: "Brand", tagline: "Build something great.", columns: [], className: "" },
          styles: {
            width: "100%",
            padding: "18px",
            radius: "24px",
            background: "rgba(0,0,0,0.18)",
            border: "1px solid rgba(255,255,255,0.18)",
          },
        },
      },
      latest: "v1",
    },
  
    Divider: {
      versions: {
        v1: {
          props: { orientation: "horizontal", className: "" },
          styles: {
            thickness: "1px",
            length: "100%",
            color: "rgba(255,255,255,0.22)",
            margin: "12px 0",
            radius: "999px",
            glow: "none",
          },
        },
      },
      latest: "v1",
    },
  
    Video: {
      versions: {
        v1: {
          props: {
            mode: "embed",
            src: "",
            poster: "",
            controls: true,
            autoPlay: false,
            muted: true,
            loop: false,
            title: "Video",
            className: "",
          },
          styles: {
            width: "100%",
            height: "240px",
            radius: "18px",
            border: "1px solid rgba(255,255,255,0.18)",
            background: "rgba(255,255,255,0.06)",
            shadow: "none",
            opacity: 1,
          },
        },
      },
      latest: "v1",
    },
  
    EmailSubscriptionForm: {
      versions: {
        v1: {
          props: {
            title: "Stay Updated",
            subtitle: "Get updates to your inbox.",
            placeholder: "Enter your email",
            buttonText: "Subscribe",
            onSubmit: null,
            className: "",
          },
          styles: {
            width: "100%",
            radius: "24px",
            padding: "16px",
            background: "rgba(0,0,0,0.16)",
            border: "1px solid rgba(255,255,255,0.22)",
            blur: "0px",
          },
        },
      },
      latest: "v1",
    },
  
    Form: {
      versions: {
        v1: {
          props: {
            title: "Contact Us",
            subtitle: "Send us a message and we’ll get back to you.",
            fields: [],
            submitText: "Send",
            onSubmit: null,
            className: "",
          },
          styles: {
            width: "100%",
            radius: "24px",
            padding: "16px",
            background: "rgba(0,0,0,0.16)",
            border: "1px solid rgba(255,255,255,0.22)",
            blur: "0px",
          },
        },
      },
      latest: "v1",
    },
  
    Page: {
      versions: {
        v1: {
          props: { className: "" },
          styles: {
            maxWidth: "1100px",
            center: true,
            padding: "24px",
            gap: "18px",
            minHeight: "100dvh",
            align: "stretch",
            background: "transparent",
            blur: "0px",
            border: "0px solid transparent",
            radius: "0px",
            shadow: "none",
          },
        },
      },
      latest: "v1",
    },
  };