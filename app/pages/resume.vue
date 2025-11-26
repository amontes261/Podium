<template>
    <title>LinkedIn | AM</title>
    <div class="d-flex flex-column align-center justify-center pageContainer">
        <img width="75" src="/logo_white.png" />
        <div class="text-center mt-7">
            <div v-if="$device.isDesktop" class="widescreenTextContainer">
                <div>
                    Something went wrong while trying to bring you to my Resume.
                </div>
                <div class="mt-10">
                    <button v-if="canGoBack" @click="goBack" class="button mr-8"> <strong>Go Back</strong> </button>
                    <button @click="visitLinkedin" class="button ml-8" role="button"> <strong>Retry</strong> </button>
                </div>
            </div>
            <div v-else class="text-center tallscreenTextContainer">
                <div>
                    Something went wrong while trying to bring you to my Resume. Click <a class="clickHereHyperlink" href="https://www.linkedin.com/in/amontes261/" target="_blank">here</a> to view it.
                </div>
            </div>
        </div>
    </div>

</template>

<script>
    export default {
        data () {
            window.location.replace("https://alexmontes.net/resume.pdf"); 
        }
    }
</script>

<style>
    .button {
        appearance: none;
        border-radius: 15px;
        box-sizing: border-box;
        cursor: pointer;
        display: inline-block;
        font-family: Roobert,-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif,"Apple Color Emoji","Segoe UI Emoji","Segoe UI Symbol";
        font-size: 26px;
        font-weight: 600;
        line-height: normal;
        margin: 0;
        min-height: 70px;
        min-width: 0;
        outline: none;
        padding: 16px 24px;
        text-align: center;
        text-decoration: none;
        transition: all 300ms cubic-bezier(.23, 1, 0.32, 1);
        user-select: none;
        -webkit-user-select: none;
        touch-action: manipulation;
        width: 35%;
        will-change: transform;
        background-color: #111111;
        border: 2px solid #222222;
        color: #DDDDDD;
        transition: 0.2s;
    }

    .button:hover {
        transform: translateY(-3px);
        box-shadow: rgba(255, 255, 255, 0.05) 0 8px 40px;
    }

    .button:active {
        box-shadow: none;
        transform: translateY(0);
    }

    .clickHereHyperlink {
        color: dodgerblue;
        text-decoration: none;
        transition: 0.2s;
    }

    .clickHereHyperlink:hover {
        color: cornflowerblue;
        font-size: 1.1em;
    }
    
    .pageContainer{
        height: 100vh;
    }

    .tallscreenTextContainer {
        font-weight: 500;
        width: 75%;
        margin-left: auto;
        margin-right: auto;
    }

    .widescreenTextContainer {
        font-size: 1.5em;
        font-weight: 500;
    }
</style>
