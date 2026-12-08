const TEAM_MEMBERS = [
    {
        id: "raboudi-yacine",
        name: "RABOUDI Yacine",
        initials: "RY",
        photo: "",
        role: "Membre de l'équipe",
        description: "Membre de l'équipe de Raise a plant"
    },
    {
        id: "bourg-solene",
        name: "BOURG Solène",
        initials: "BS",
        photo: "",
        role: "Membre de l'équipe",
        description: "Membre de l'équipe de Raise a plant"
    },
    {
        id: "ishaq-faizan",
        name: "ISHAQ Faizan",
        initials: "IF",
        photo: "",
        role: "Membre de l'équipe",
        description: "Membre de l'équipe de Raise a plant"
    },
    {
        id: "badedji-antoine",
        name: "BADEDJI Antoine",
        initials: "BA",
        photo: "../img/moi.jpg",
        role: "Membre de l'équipe",
        description: "Membre de l'équipe de Raise a plant"
    },
    {
        id: "lin-huang-christophe",
        name: "LIN HUANG Christophe",
        initials: "LHC",
        photo: "",
        role: "Membre de l'équipe",
        description: "Membre de l'équipe de Raise a plant"
    }
];

const previewListEl = document.getElementById("team-preview-list");
const detailCardEl = document.getElementById("member-detail");
let selectedId = TEAM_MEMBERS[0]?.id ?? null;

function createAvatarElement(member, isLarge = false) {
    if (member.photo) {
        const img = document.createElement("img");
        img.src = member.photo;
        img.alt = `Portrait de ${member.name}`;
        img.className = isLarge ? "member-photo-lg" : "member-avatar-sm";
        return img;
    }
    const fallback = document.createElement("div");
    fallback.className = isLarge ? "member-photo-lg" : "member-avatar-sm";
    fallback.setAttribute("aria-hidden", "true");
    fallback.textContent = member.initials;
    return fallback;
}

function renderPreviews() {
    previewListEl.innerHTML = "";

    TEAM_MEMBERS.forEach((member) => {
        const isSelected = member.id === selectedId;
        const li = document.createElement("li");

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `member-preview-btn${isSelected ? " is-selected" : ""}`;
        btn.setAttribute("aria-pressed", String(isSelected));

        btn.appendChild(createAvatarElement(member, false));

        const nameEl = document.createElement("span");
        nameEl.className = "member-preview-name";
        nameEl.textContent = member.name;

        const roleEl = document.createElement("span");
        roleEl.className = "member-preview-role";
        roleEl.textContent = member.role;

        const bioEl = document.createElement("span");
        bioEl.className = "hint";
        bioEl.textContent = member.shortBio;

        const ctaEl = document.createElement("span");
        ctaEl.className = "member-preview-cta";
        ctaEl.textContent = isSelected ? "Présentation affichée" : "Voir la présentation →";

        btn.append(nameEl, roleEl, bioEl, ctaEl);
        btn.addEventListener("click", () => {
            selectedId = member.id;
            renderPreviews();
            renderDetail(member);
        });

        li.appendChild(btn);
        previewListEl.appendChild(li);
    });
}

function renderDetail(member) {
    if (!member) return;
    detailCardEl.innerHTML = "";

    detailCardEl.appendChild(createAvatarElement(member, true));

    const content = document.createElement("div");

    const header = document.createElement("div");
    header.className = "member-detail-header";

    const titleGroup = document.createElement("div");
    const h3 = document.createElement("h3");
    h3.textContent = member.name;

    const roleP = document.createElement("p");
    roleP.className = "scientific";
    roleP.style.margin = ".15rem 0 0";
    roleP.textContent = member.role;

    titleGroup.append(h3, roleP);
    header.appendChild(titleGroup);

    if (member.tags && member.tags.length > 0) {
        const chipsUl = document.createElement("ul");
        chipsUl.className = "chips";
        member.tags.forEach((tag, idx) => {
            const chipLi = document.createElement("li");
            chipLi.className = `chip${idx === 0 ? " chip-category" : ""}`;
            chipLi.textContent = tag;
            chipsUl.appendChild(chipLi);
        });
        header.appendChild(chipsUl);
    }

    const descP = document.createElement("p");
    descP.textContent = member.description;

    const metaDiv = document.createElement("div");
    metaDiv.className = "member-detail-meta";
    metaDiv.innerHTML = `<p style="margin-bottom:0;"><strong>Contribution :</strong> ${member.contribution}</p>`;

    content.append(header, descP, metaDiv);
    detailCardEl.appendChild(content);
}

renderPreviews();
renderDetail(TEAM_MEMBERS.find((m) => m.id === selectedId));