const status=document.getElementById('startupStatus'),main=document.querySelector('main');
// Show the shell before map measurements; surface initialization failures.
try{
  main.hidden=false;
  await import('./app.js');
  status.remove();
}catch(error){
  main.hidden=true;status.textContent='ChronoAtlas could not load: '+error.message+'. Refresh, or check that all data files were deployed.';
  console.error(error);
}
