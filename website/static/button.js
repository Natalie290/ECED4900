let laneNum = 1;

  const dropdownButton = document.getElementById('dropdownMenuButton');
  const dropdownItems = document.querySelectorAll('.dropdown-item');

  dropdownItems.forEach(item => {
    item.addEventListener('click', () => {
      laneNum = parseInt(item.textContent.trim());
      dropdownButton.textContent = `Lane #${laneNum}`;
      writeToSystem("Lane #"+ laneNum + " Selected");
    });
  });


function displayOrCollapseElements(displayId, collapseId ){
    var display = document.getElementById(displayId);
    var collapse = document.getElementById(collapseId);
        display.style.display = "block";
        collapse.style.display = "none";
}

function updateConfidenceLabel(value, displayId){
    document.getElementById(displayId).innerText=value + '%';
}
