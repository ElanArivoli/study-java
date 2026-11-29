(() => {
  "use strict";

  const items = [
    { href: "core-java-interview-questions.html", label: "Core Java Questions" },
    { href: "collections.html", label: "Collections Framework" },
    { href: "java-8-interview-questions.html", label: "Java 8 Deep Dive" },
    { href: "multithreading-concurrency.html", label: "Multithreading & Concurrency" },
    { href: "company-interview-questions.html", label: "Company Interview Questions" },
    { href: "java-interview-revision-notes.html", label: "Revision Notes" },
    { href: "spring.html", label: "Spring" },
    { href: "microservices-interview-questions.html", label: "Microservices" },
    { href: "angular-interview-questions.html", label: "Angular" }
  ];

  let currentFile = "";
  try {
    currentFile = decodeURIComponent(window.location.pathname.split("/").pop() || "").toLowerCase();
  } catch (_) {
    currentFile = (window.location.pathname.split("/").pop() || "").toLowerCase();
  }
  const activeHref = currentFile.startsWith("spring-")
    ? "spring.html"
    : (currentFile === "index.html" ? "" : currentFile);

  document.querySelectorAll(".sidebar .nav-list").forEach(list => {
    list.replaceChildren();
    items.forEach((item, index) => {
      const li = document.createElement("li");
      const link = document.createElement("a");
      link.href = item.href;
      if (item.href === activeHref) link.setAttribute("aria-current", "page");

      const icon = document.createElement("span");
      icon.className = "nav-icon";
      icon.textContent = String(index + 1).padStart(2, "0");

      const label = document.createElement("span");
      label.className = "nav-text";
      label.textContent = item.label;

      link.append(icon, label);
      li.appendChild(link);
      list.appendChild(li);
    });
  });
})();