export default {
  devIndicators: false,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/journey/9", destination: "/achievements", permanent: false },
      {
        source: "/journey/:step?",
        destination: "/work-experience",
        permanent: false,
      },
    ];
  },
};
