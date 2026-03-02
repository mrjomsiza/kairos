// src/DefaultsByType.js
export const DEFAULTS_BY_TYPE = {
  Page: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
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
  },

  Header: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
        styles: {
          width: "100%",
          padding: "14px 16px",
          margin: "0",
          radius: "0px",
          background: "transparent",
          border: "1px solid rgba(255,255,255,0.0)",
          blur: "0px",
          shadow: "none",
          align: "center",
          justify: "space-between",
          gap: "12px",
          wrap: "wrap",
          sticky: false,
          top: "0px",
          zIndex: 50,
        },
      },
    },
  },

  Section: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
        styles: {
          direction: "column",
          gap: "12px",
          padding: "18px",
          radius: "0px",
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
  },

  Div: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
        styles: {
          width: "100%",
          maxWidth: "1100px",
          padding: "0px",
          margin: "0 auto",
          minHeight: "auto",
          height: "auto",

          background: "transparent",
          border: "1px solid rgba(255,255,255,0.0)",
          radius: "0px",

          display: "flex",
          direction: "column",
          gap: "0px",
          justify: "flex-start",
          wrap: "nowrap",
          align: "stretch",

          hoverLift: "0px",
          hoverGlow: "none",
          hoverBorder: "1px solid rgba(255,255,255,0.0)",
        },
      },
    },
  },

  Row: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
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
  },

  Column: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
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
  },

  Grid: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
        styles: {
          columns: "auto",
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
  },

  Stack: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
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
  },

  Text: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          text: "",
          variant: "p",
        },
        styles: {
          color: "#ffffff",
          fontSize: undefined,
          fontWeight: undefined,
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

          // link styles
          href: "",
          target: "",
          rel: "",
          linkColor: "",
          linkHoverColor: "",
          linkUnderline: "none",
          linkHoverUnderline: "underline",
          linkHoverBg: "transparent",
          linkHoverLift: "0px",
        },
      },
    },
  },

  Image: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          src: "",
          alt: "",
        },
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
  },

  Video: {
    latest: "v1",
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
  },

  Button: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          text: "Button",
          href: "",
        },
        styles: {
          width: "fit-content",
          padding: "12px 16px",
          radius: "14px",
          fontSize: "14px",
          fontWeight: 800,
          color: "#ffffff",
          background:
            "linear-gradient(110deg, #ff4fd8 0%, #7c5cff 45%, #29b6ff 100%)",
          border: "1px solid rgba(255,255,255,0.35)",
          shadow: "0 10px 25px rgba(124, 92, 255, 0.20)",
          align: "center",
          disabled: false,
        },
      },
    },
  },

  Card: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          title: "",
          subtitle: "",
        },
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
  },

  Divider: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          orientation: "horizontal",
        },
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
  },

  Form: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          title: "Contact Us",
          subtitle: "Send us a message and we’ll get back to you.",
          fields: [
            { name: "name", label: "Name", type: "text", placeholder: "Your name", required: true },
            { name: "email", label: "Email", type: "email", placeholder: "you@email.com", required: true },
            { name: "message", label: "Message", type: "textarea", placeholder: "How can we help?", required: true },
          ],
          submitText: "Send",
          onSubmit: null,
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
  },

  EmailSubscriptionForm: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          title: "Stay Updated",
          subtitle: "Get updates to your inbox.",
          placeholder: "Enter your email",
          buttonText: "Subscribe",
          onSubmit: null,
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
  },

  NavigationBar: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          brand: "Brand",
          links: [
            { label: "Home", href: "#home" },
            { label: "About", href: "#about" },
            { label: "Contact", href: "#contact" },
          ],
          action: undefined,
        },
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
  },

  Footer: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          brand: "Brand",
          tagline: "Build something great.",
          columns: [],
          copyright: undefined,
        },
        styles: {
          width: "100%",
          padding: "18px",
          radius: "24px",
          background: "rgba(0,0,0,0.18)",
          border: "1px solid rgba(255,255,255,0.18)",
        },
      },
    },
  },

  Ul: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
        styles: {
          width: "100%",
          padding: "0",
          margin: "0",
          gap: "8px",
          marker: "disc",
          markerPosition: "outside",
          align: "stretch",
          background: "transparent",
          border: "1px solid rgba(255,255,255,0.0)",
          radius: "0px",
        },
      },
    },
  },

  Li: {
    latest: "v1",
    versions: {
      v1: {
        props: {},
        styles: {
          padding: "6px 8px",
          margin: "0",
          background: "transparent",
          border: "1px solid rgba(255,255,255,0.0)",
          radius: "12px",
          color: "inherit",
          hoverBg: "rgba(255,255,255,0.06)",
          hoverBorder: "1px solid rgba(255,255,255,0.14)",
          hoverLift: "-1px",
        },
      },
    },
  },

  Select: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          label: "",
          value: "",
          options: [],
          onChange: null,
        },
        styles: {
          width: "100%",
          padding: "12px 12px",
          radius: "14px",
          border: "1px solid rgba(255,255,255,0.22)",
          background: "rgba(255,255,255,0.10)",
          color: "#ffffff",
          labelColor: "rgba(255,255,255,0.85)",
          focusBorder: "rgba(41, 182, 255, 0.55)",
          focusRing: "0 0 0 3px rgba(41, 182, 255, 0.18)",
        },
      },
    },
  },

  Dropdown: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          label: "",
          name: "dropdown",
          value: "",
          options: [],
          onChange: null,
        },
        styles: {
          width: "fit-content",
          minWidth: "160px",
          padding: "10px 12px",
          radius: "14px",
          border: "1px solid rgba(255,255,255,0.22)",
          background: "rgba(255,255,255,0.10)",
          blur: "10px",

          labelColor: "rgba(255,255,255,0.85)",
          textColor: "#ffffff",
          placeholder: "Select…",

          menuRadius: "14px",
          menuBorder: "1px solid rgba(255,255,255,0.18)",
          menuBackground: "rgba(0,0,0,0.55)",
          menuShadow: "0 14px 30px rgba(0,0,0,0.28)",
          menuPadding: "8px",
          menuGap: "6px",
          menuMaxHeight: "320px",

          itemPadding: "10px 10px",
          itemRadius: "12px",
          itemHoverBg: "rgba(255,255,255,0.10)",
          itemHoverLift: "-1px",
          itemActiveBg: "rgba(41, 182, 255, 0.14)",
          itemActiveBorder: "1px solid rgba(41, 182, 255, 0.22)",

          caret: "▾",
          caretOpacity: 0.85,

          menuTop: "calc(100% + 8px)",
          menuRight: "auto",
          menuLeft: "0px",

          hoverBg: "rgba(255,255,255,0.14)",
          hoverLift: "-1px",
        },
      },
    },
  },

  ShopItemCard: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          name: "Product Name",
          description: "Short product description goes here.",
          imageSrc: "",
          imageAlt: "Product image",
          price: "$0.00",
          compareAtPrice: "",
          badge: "",
          href: "",
          onAddToCart: null,
        },
        styles: {
          width: "100%",
          padding: "14px",
          radius: "22px",
          background: "rgba(0,0,0,0.16)",
          border: "1px solid rgba(255,255,255,0.18)",
          shadow: "none",

          mediaHeight: "190px",
          mediaRadius: "18px",

          titleSize: "16px",
          descSize: "13px",
          priceSize: "16px",

          hoverLift: "-1px",
          hoverGlow: "0 10px 25px rgba(41, 182, 255, 0.14)",
          hoverBorder: "1px solid rgba(255,255,255,0.28)",

          btnBg: "linear-gradient(110deg, #ff4fd8 0%, #7c5cff 45%, #29b6ff 100%)",
          btnBorder: "1px solid rgba(255,255,255,0.35)",
          btnRadius: "14px",
        },
      },
    },
  },

  ShopGrid: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          websiteId: "",
          collectionPath: "",
        },
        styles: {
          width: "100%",
          padding: "0px",
          gap: "14px",
          columns: "auto",
          minItemWidth: "240px",
          align: "stretch",
          radius: "0px",
          background: "transparent",
          border: "1px solid rgba(255,255,255,0.0)",

          emptyTitle: "No products yet",
          emptySubtitle: "Add items in your shop collection to show them here.",

          loadingTitle: "Loading products…",
          loadingSubtitle: "Please wait a moment.",

          errorTitle: "Couldn’t load products",
          errorSubtitle: "Check your shop collection path or Firestore rules.",

          hoverLift: "0px",
          hoverGlow: "none",
          hoverBorder: "1px solid rgba(255,255,255,0.0)",

          orderField: "sortIndex",
          orderDirection: "asc",
          maxItems: 60,
        },
      },
    },
  },

  ProfileIndicator: {
    latest: "v1",
    versions: {
      v1: {
        props: {
          userName: "",
          isLoggedIn: false,
          onClick: null,
        },
        styles: {
          padding: "8px 10px",
          radius: "999px",
          background: "rgba(255,255,255,0.10)",
          border: "1px solid rgba(255,255,255,0.22)",
          gap: "8px",
          textColor: "#ffffff",
          hoverBg: "rgba(255,255,255,0.14)",
          hoverLift: "-1px",
        },
      },
    },
  },
};