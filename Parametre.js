(function () {
      var form = document.getElementById("settings-form");
      var saveButton = document.getElementById("save-button");
      var saveStatus = document.getElementById("save-status");
      var dataStatus = document.getElementById("data-status");
      var displayName = document.getElementById("display-name");
      var locationEnabled = document.getElementById("location-enabled");
      var reportsEnabled = document.getElementById("reports-enabled");
      var exportButton = document.getElementById("export-button");
      var deleteButton = document.getElementById("delete-button");

      function showStatus(element, message, state) {
        element.textContent = message;
        element.dataset.state = state || "";
      }

      function selectedLevel() {
        var selected = form.querySelector('input[name="surfingLevel"]:checked');
        return selected ? selected.value : "";
      }

      function setLevel(level) {
        var option = form.querySelector('input[name="surfingLevel"][value="' + level + '"]');
        if (option) option.checked = true;
      }

      async function request(url, options) {
        var response = await fetch(url, options);
        var result = await response.json();
        if (!response.ok) throw new Error(result.error || "Une erreur est survenue.");
        return result;
      }

      async function loadSettings() {
        try {
          var settings = await request("/api/settings");
          displayName.value = settings.displayName;
          setLevel(settings.surfingLevel);
          locationEnabled.checked = settings.locationEnabled;
          reportsEnabled.checked = settings.reportsEnabled;
        } catch (error) {
          showStatus(saveStatus, "Impossible de charger tes réglages. Vérifie que le serveur est démarré, puis actualise la page.", "error");
        }
      }

      form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!form.reportValidity()) return;
        saveButton.disabled = true;
        showStatus(saveStatus, "Enregistrement…");
        try {
          await request("/api/settings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              displayName: displayName.value.trim(),
              surfingLevel: selectedLevel(),
              locationEnabled: locationEnabled.checked,
              reportsEnabled: reportsEnabled.checked
            })
          });
          showStatus(saveStatus, "Tes réglages sont enregistrés.", "success");
        } catch (error) {
          showStatus(saveStatus, error.message, "error");
        } finally {
          saveButton.disabled = false;
        }
      });

      exportButton.addEventListener("click", async function () {
        exportButton.disabled = true;
        showStatus(dataStatus, "Préparation du téléchargement…");
        try {
          var settings = await request("/api/settings");
          var file = new Blob([JSON.stringify(settings, null, 2)], { type: "application/json" });
          var link = document.createElement("a");
          link.href = URL.createObjectURL(file);
          link.download = "mes-reglages-swellr.json";
          link.click();
          URL.revokeObjectURL(link.href);
          showStatus(dataStatus, "Le téléchargement de tes données a commencé.", "success");
        } catch (error) {
          showStatus(dataStatus, error.message, "error");
        } finally {
          exportButton.disabled = false;
        }
      });

      deleteButton.addEventListener("click", async function () {
        if (!window.confirm("Effacer tes réglages enregistrés pour cet appareil ? Cette action est définitive.")) return;
        deleteButton.disabled = true;
        showStatus(dataStatus, "Suppression…");
        try {
          await request("/api/settings", { method: "DELETE" });
          form.reset();
          showStatus(dataStatus, "Tes données ont été effacées.", "success");
        } catch (error) {
          showStatus(dataStatus, error.message, "error");
        } finally {
          deleteButton.disabled = false;
        }
      });

      loadSettings();
    })();
